import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Bell, CheckCircle2, Maximize2, Minus, Plus, RotateCcw, ShieldCheck, ShoppingCart, Truck, X } from 'lucide-react';
import Breadcrumb from '../components/product/Breadcrumb';
import ProductImage from '../components/product/ProductImage';
import ProductCard from '../components/product/ProductCard';
import ProductReviews, { Stars } from '../components/product/ProductReviews';
import { formatPrice, discountPercent } from '/src/utils/product.js';
import { getProduct, listProducts } from '../service/productApi';
import { addProductToCart } from '../service/cartService';
import useAddToCart from '../hooks/useAddToCart';
import { useComingSoon } from '../context/ComingSoonContext';
import { track } from '../utils/tracker';

const TABS = ['Mô tả', 'Thông số kỹ thuật', 'Đánh giá'];

// ---- Biến thể (màu, dung lượng...) ----
const variantMatches = (v, group, value) => (group.byName ? v.name === value : v.options[group.name] === value);

/** Biến thể khớp đủ mọi nhóm đã chọn, chưa chọn đủ thì null */
function findVariant(variants, groups, sel) {
  if (!groups.length || groups.some((g) => !sel[g.name])) return null;
  return variants.find((v) => groups.every((g) => variantMatches(v, g, sel[g.name]))) ?? null;
}

/** Lựa chọn còn mua được: có biến thể còn hàng khớp lựa chọn này + các nhóm khác đã chọn */
function valueState(variants, groups, sel, group, value) {
  const candidates = variants.filter((v) => variantMatches(v, group, value)
    && groups.every((g) => g.name === group.name || !sel[g.name] || variantMatches(v, g, sel[g.name])));
  if (!candidates.length) return 'none';
  return candidates.some((v) => !v.outOfStock) ? 'ok' : 'soldout';
}

function VariantPicker({ groups, variants, sel, onPick, highlight }) {
  return (
    <div className={`mt-5 space-y-4 rounded-xl ${highlight ? 'bg-red-50/60 p-3 ring-1 ring-red-200' : ''}`}>
      {groups.map((g) => (
        <div key={g.name}>
          <p className="mb-2 text-sm font-medium text-gray-900">
            {g.name}{sel[g.name] && <span className="font-normal text-gray-500">: {sel[g.name]}</span>}
          </p>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={g.name}>
            {g.values.map((val) => {
              const state = valueState(variants, groups, sel, g, val);
              const active = sel[g.name] === val;
              return (
                <button key={val} type="button" role="radio" aria-checked={active} disabled={state === 'none'}
                  onClick={() => onPick(g.name, active ? undefined : val)}
                  title={state === 'soldout' ? 'Tạm hết hàng' : state === 'none' ? 'Không có phiên bản này' : val}
                  className={`relative min-h-10 rounded-lg border px-4 py-2 text-sm transition ${active
                    ? 'border-green-600 bg-green-50 font-semibold text-green-700'
                    : 'border-gray-300 text-gray-800 hover:border-gray-500'} ${state !== 'ok' ? 'text-gray-400 line-through decoration-gray-400' : ''} disabled:cursor-not-allowed disabled:opacity-40`}>
                  {val}
                </button>
              );
            })}
          </div>
        </div>
      ))}
      {highlight && <p className="text-sm font-medium text-red-600">Vui lòng chọn {groups.filter((g) => !sel[g.name]).map((g) => g.name.toLowerCase()).join(', ')}.</p>}
    </div>
  );
}

function Toast({ toast, onClose }) {
  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(onClose, 3500);
    return () => clearTimeout(t);
  }, [toast, onClose]);
  if (!toast) return null;
  return (
    <div role="status" className={`fixed right-6 top-24 z-50 flex w-80 gap-3 rounded-xl border p-4 shadow-lg ${toast.error ? 'border-red-200 bg-red-50' : 'border-green-200 bg-green-50'}`}>
      <CheckCircle2 size={20} className={toast.error ? 'text-red-600' : 'text-green-600'} />
      <div className="flex-1 text-sm">
        <p className="font-semibold text-gray-900">{toast.title}</p>
        <p className="text-gray-600">{toast.message}</p>
      </div>
      <button type="button" onClick={onClose} aria-label="Đóng"><X size={16} className="text-gray-500" /></button>
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div className="mx-auto grid max-w-container animate-pulse gap-10 px-6 py-8 md:grid-cols-2">
      <div className="aspect-square rounded-2xl bg-gray-100" />
      <div className="space-y-4"><div className="h-4 w-16 rounded bg-gray-100" /><div className="h-9 w-3/4 rounded bg-gray-100" /><div className="h-8 w-40 rounded bg-gray-100" /><div className="h-24 rounded bg-gray-100" /><div className="h-12 rounded bg-gray-100" /></div>
    </div>
  );
}

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [imgIndex, setImgIndex] = useState(0);
  const [qty, setQty] = useState(1);
  const [tab, setTab] = useState(1);
  const [sel, setSel] = useState({});          // lựa chọn biến thể: { 'Màu sắc': 'Đen', ... }
  const [needPick, setNeedPick] = useState(false);
  const [zoom, setZoom] = useState(false);
  const [toast, setToast] = useState(null);
  const comingSoon = useComingSoon();
  const addItem = useAddToCart();

  useEffect(() => {
    let cancelled = false;
    setLoading(true); setError(null); setImgIndex(0); setQty(1); setRelated([]); setSel({}); setNeedPick(false);
    window.scrollTo({ top: 0 });
    getProduct(id)
      .then(async (p) => {
        if (cancelled) return;
        setProduct(p);
        // Nhóm chỉ có 1 giá trị (vd chỉ 1 màu) thì chọn sẵn
        const pre = {};
        p.optionGroups.forEach((g) => { if (g.values.length === 1) pre[g.name] = g.values[0]; });
        setSel(pre);
        setTab(p.specs.length ? 1 : 0);
        track('VIEW_PRODUCT', { productId: p.id }); // dữ liệu cho "Được xem nhiều nhất" (top-products)
        try {
          const r = await listProducts({ categoryId: p.categoryId ?? undefined, size: 5 });
          if (!cancelled) setRelated(r.items.filter((x) => x.id !== p.id).slice(0, 4));
        } catch { /* sản phẩm liên quan là phần phụ, bỏ qua lỗi */ }
      })
      .catch((e) => !cancelled && setError(e))
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
  }, [id]);

  if (loading) return <DetailSkeleton />;
  if (error || !product) {
    const notFound = error?.status === 404 || error?.status === 400;
    return (
      <div className="mx-auto max-w-container px-6 py-24 text-center">
        <h1 className="text-2xl font-bold text-gray-900">{notFound ? 'Không tìm thấy sản phẩm' : 'Không tải được sản phẩm'}</h1>
        <p className="mt-2 text-gray-600">{notFound ? 'Sản phẩm có thể đã bị xóa hoặc đường dẫn không đúng.' : error?.message}</p>
        <Link to="/products" className="mt-6 inline-flex h-11 items-center rounded-lg bg-green-600 px-6 text-sm font-semibold text-white hover:bg-green-700">Xem tất cả sản phẩm</Link>
      </div>
    );
  }

  // ---- Biến thể đang chọn: giá, tồn kho, ảnh lấy theo biến thể ----
  const activeVariants = product.variants.filter((v) => v.active);
  const groups = product.optionGroups;
  const hasVariants = activeVariants.length > 0;
  const variant = hasVariants ? findVariant(activeVariants, groups, sel) : null;
  const prices = activeVariants.map((v) => v.price);
  const minPrice = prices.length ? Math.min(...prices) : product.price;
  const priceRange = prices.length > 1 && Math.max(...prices) !== minPrice;
  const price = variant ? variant.price : hasVariants ? minPrice : product.price;
  const stock = variant ? variant.stock : product.stock;
  const outOfStock = variant ? variant.outOfStock : product.outOfStock;

  const off = discountPercent(price, product.oldPrice);
  const max = Math.max(stock, 1);
  const highlights = product.specs.slice(0, 4).map((s) => s.value);
  const baseImages = product.images.length ? product.images : [null];
  // Ảnh riêng của biến thể chưa có trong thư viện -> thêm lên đầu
  const images = variant?.image && !baseImages.includes(variant.image) ? [variant.image, ...baseImages] : baseImages;
  const idx = Math.min(imgIndex, images.length - 1);

  const pick = (group, value) => {
    const next = { ...sel, [group]: value };
    if (!value) delete next[group];
    setSel(next);
    setNeedPick(false);
    const v = findVariant(activeVariants, groups, next);
    if (v) {
      setQty((q) => Math.min(q, Math.max(v.stock, 1)));
      if (v.image) {
        const list = baseImages.includes(v.image) ? baseImages : [v.image, ...baseImages];
        setImgIndex(Math.max(0, list.indexOf(v.image)));
      }
    }
  };

  const addToCart = async () => {
    if (hasVariants && !variant) {
      setNeedPick(true);
      return false;
    }
    return addItem(product, qty, variant);
  };
  const openReviews = () => {
    setTab(2);
    document.getElementById('product-tabs')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  // Tab Đánh giá báo số liệu mới (sau khi khách gửi / sửa / xóa) -> cập nhật phần đầu trang
  const onReviewSummary = (s) => setProduct((p) => (p ? { ...p, rating: s.average, reviewCount: s.count } : p));
  const buyNow = async () => { if (await addToCart()) navigate('/cart'); };

  const stepBtn = 'flex h-10 w-10 items-center justify-center text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:text-gray-300';

  return (
    <div className="mx-auto max-w-container px-6 py-8">
      <Toast toast={toast} onClose={() => setToast(null)} />
      <Breadcrumb items={[
        { label: 'Trang chủ', to: '/' },
        ...(product.category ? [{ label: product.category, to: product.categoryId ? `/products?category=${product.categoryId}` : '/products' }] : []),
        ...(product.brand ? [{ label: product.brand, to: product.brandId ? `/products?brand=${product.brandId}` : '/products' }] : []),
        { label: product.name },
      ]} />

      <div className="mt-6 grid gap-10 md:grid-cols-[1fr_1fr]">
        {/* Thư viện ảnh */}
        <div>
          <div className="relative aspect-square overflow-hidden rounded-2xl bg-gray-50">
            {outOfStock && <span className="absolute left-4 top-4 z-10 rounded-full bg-gray-900 px-3 py-1 text-xs font-medium text-white">Hết hàng</span>}
            <button type="button" onClick={() => setZoom(true)} aria-label="Phóng to ảnh"
              className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-lg border border-gray-200 bg-white hover:border-green-600"><Maximize2 size={18} /></button>
            <div className={`h-full w-full p-10 ${outOfStock ? 'opacity-60' : ''}`}>
              <ProductImage key={images[idx]} src={images[idx]} alt={product.name} category={product.category} name={product.name} iconSize={220} />
            </div>
          </div>
          {images.length > 1 && (
            <div className="mt-3 grid grid-cols-5 gap-3">
              {images.slice(0, 5).map((src, i) => (
                <button key={src ?? i} type="button" onClick={() => setImgIndex(i)} aria-label={`Ảnh ${i + 1}`}
                  className={`aspect-[4/3] overflow-hidden rounded-xl border-2 bg-gray-50 p-1 ${i === idx ? 'border-green-600' : 'border-transparent hover:border-gray-300'}`}>
                  <ProductImage src={src} alt="" category={product.category} name={product.name} iconSize={36} />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Thông tin */}
        <div>
          {product.brand && <p className="text-sm font-semibold text-green-700">{product.brand}</p>}
          <h1 className="mt-1 text-3xl font-bold text-gray-900">{product.name}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-gray-500">
            {product.sku && <span>SKU: {product.sku}</span>}
            {product.reviewCount > 0 && product.rating != null ? (
              <button type="button" onClick={openReviews} className="flex items-center gap-1.5 hover:text-gray-700">
                <Stars value={Number(product.rating)} />
                <b className="text-gray-900">{Number(product.rating).toFixed(1)}</b> ({product.reviewCount} đánh giá)
              </button>
            ) : (
              <button type="button" onClick={openReviews} className="flex items-center gap-1.5 hover:text-gray-700">
                <Stars value={0} /> Chưa có đánh giá
              </button>
            )}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <span className="text-3xl font-bold text-green-700">
              {hasVariants && !variant && priceRange && <span className="mr-1.5 text-lg font-medium text-gray-500">Từ</span>}
              {formatPrice(price)}
            </span>
            {product.oldPrice > price && <span className="text-gray-400 line-through">{formatPrice(product.oldPrice)}</span>}
            {off > 0 && <span className="rounded-full bg-green-600 px-2.5 py-0.5 text-xs font-semibold text-white">-{off}%</span>}
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            {outOfStock ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-3 py-1 text-xs font-medium text-red-600"><span className="h-1.5 w-1.5 rounded-full bg-red-600" />{variant ? 'Phiên bản này tạm hết hàng' : 'Hết hàng'}</span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-green-50 px-3 py-1 text-xs font-medium text-green-700"><span className="h-1.5 w-1.5 rounded-full bg-green-600" />Còn {stock} sản phẩm{hasVariants && !variant ? ' (tất cả phiên bản)' : ''}</span>
            )}
            {variant?.sku && <span className="text-xs text-gray-500">SKU: {variant.sku}</span>}
          </div>

          {hasVariants && (
            <VariantPicker groups={groups} variants={activeVariants} sel={sel} onPick={pick} highlight={needPick} />
          )}

          {highlights.length > 0 && (
            <ul className="mt-5 space-y-2.5 border-t border-gray-200 pt-5">
              {highlights.map((h) => (
                <li key={h} className="flex items-start gap-2.5 text-sm text-gray-800"><CheckCircle2 size={18} strokeWidth={1.5} className="mt-0.5 shrink-0 text-green-600" />{h}</li>
              ))}
            </ul>
          )}

          <div className="mt-6">
            <p className="mb-2 text-sm font-medium text-gray-900">Số lượng</p>
            <div className="flex items-center gap-3">
              <div className="flex items-center overflow-hidden rounded-lg border border-gray-300">
                <button type="button" aria-label="Giảm" disabled={outOfStock || qty <= 1} onClick={() => setQty((q) => q - 1)} className={stepBtn}><Minus size={16} /></button>
                <span className={`w-12 text-center text-sm ${outOfStock ? 'text-gray-300' : ''}`}>{qty}</span>
                <button type="button" aria-label="Tăng" disabled={outOfStock || qty >= max} onClick={() => setQty((q) => q + 1)} className={stepBtn}><Plus size={16} /></button>
              </div>
              {!outOfStock && <span className="text-xs text-gray-500">Tối đa {stock} sản phẩm</span>}
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <button type="button" disabled={outOfStock} onClick={addToCart}
              className="flex h-12 items-center justify-center gap-2 rounded-lg bg-green-600 font-semibold text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-400">
              <ShoppingCart size={18} /> Thêm vào giỏ hàng
            </button>
            {outOfStock ? (
              <button type="button" onClick={() => comingSoon({ feature: 'Thông báo khi có hàng', message: 'Chức năng nhận thông báo khi sản phẩm có hàng trở lại sẽ sớm được cập nhật. Bạn có thể liên hệ hotline 1900 0000 để được hỗ trợ.' })}
                className="flex h-12 items-center justify-center gap-2 rounded-lg border border-gray-300 font-semibold text-gray-900 hover:border-green-600"><Bell size={18} /> Báo khi có hàng</button>
            ) : (
              <button type="button" onClick={buyNow} className="h-12 rounded-lg border border-gray-300 font-semibold text-gray-900 hover:border-green-600">Mua ngay</button>
            )}
          </div>
          {outOfStock && <p className="mt-3 text-sm text-gray-600">Sản phẩm tạm hết hàng. Để lại email, chúng tôi sẽ báo ngay khi có hàng trở lại.</p>}

          <ul className="mt-6 space-y-3 rounded-2xl border border-gray-200 bg-gray-50 p-5 text-sm text-gray-800">
            {[[ShieldCheck, 'Bảo hành chính hãng 24 tháng'], [RotateCcw, 'Đổi trả trong 30 ngày nếu lỗi từ nhà sản xuất'], [Truck, 'Miễn phí giao hàng cho đơn từ 2.000.000₫']].map(([Icon, t]) => (
              <li key={t} className="flex items-center gap-3"><span className="flex h-8 w-8 items-center justify-center rounded-lg bg-green-50 text-green-600"><Icon size={16} /></span>{t}</li>
            ))}
          </ul>
        </div>
      </div>

      {/* Tabs */}
      <div id="product-tabs" className="mt-14 scroll-mt-28">
        <div role="tablist" className="flex gap-6 border-b border-gray-200">
          {TABS.map((t, i) => (
            <button key={t} role="tab" aria-selected={tab === i} type="button" onClick={() => setTab(i)}
              className={`-mb-px border-b-2 px-1 pb-3 text-sm font-medium ${tab === i ? 'border-green-600 text-green-700' : 'border-transparent text-gray-600 hover:text-gray-900'}`}>
              {i === 2 ? `${t} (${product.reviewCount})` : t}
            </button>
          ))}
        </div>
        <div className="mt-5">
          {tab === 0 && (product.description
            ? <p className="max-w-3xl whitespace-pre-line text-sm leading-7 text-gray-700">{product.description}</p>
            : <p className="text-sm text-gray-500">Chưa có mô tả cho sản phẩm này.</p>)}
          {tab === 1 && (product.specs.length ? (
            <dl className="overflow-hidden rounded-2xl border border-gray-200 text-sm">
              {product.specs.map((s, i) => (
                <div key={s.name} className={`grid grid-cols-[200px_1fr] gap-4 px-6 py-3.5 ${i % 2 ? 'bg-gray-50' : 'bg-white'}`}>
                  <dt className="text-gray-600">{s.name}</dt><dd className="text-gray-900">{s.value}</dd>
                </div>
              ))}
            </dl>
          ) : <p className="text-sm text-gray-500">Chưa có thông số kỹ thuật.</p>)}
          {tab === 2 && <ProductReviews productId={product.id} onSummaryChange={onReviewSummary} />}
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-16">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-2xl font-bold text-gray-900">Sản phẩm liên quan</h2>
            <Link to={product.categoryId ? `/products?category=${product.categoryId}` : '/products'} className="text-sm font-medium text-green-700 hover:underline">Xem tất cả →</Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((p) => <ProductCard key={p.id} product={p} onAdd={ (x) => addItem(x)}/>)}
          </div>
        </section>
      )}

      {zoom && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-6" onClick={() => setZoom(false)} role="dialog" aria-modal="true">
          <button type="button" aria-label="Đóng" className="absolute right-6 top-6 text-white"><X size={28} /></button>
          <div className="h-[80vh] w-full max-w-4xl rounded-2xl bg-white p-8" onClick={(e) => e.stopPropagation()}>
            <ProductImage src={images[idx]} alt={product.name} category={product.category} name={product.name} iconSize={280} />
          </div>
        </div>
      )}
    </div>
  );
}
