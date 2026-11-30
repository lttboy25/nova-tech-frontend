import { useEffect, useMemo, useRef, useState } from 'react';
import { track } from '../utils/tracker';
import { useSearchParams } from 'react-router-dom';
import { ChevronDown, LayoutGrid, List, SlidersHorizontal, X, SearchX } from 'lucide-react';
import Breadcrumb from '../components/product/Breadcrumb';
import FilterSidebar from '../components/product/FilterSidebar';
import ProductCard, { ProductCardSkeleton } from '../components/product/ProductCard';
import Pagination from '../components/product/Pagination';
import MostViewedProducts from '../components/product/MostViewedProducts';
import { formatPrice } from '/src/utils/product.js';
import { SORTS, getBrands, getCategories, listProducts } from '../service/productApi';
import useAddToCart from '../hooks/useAddToCart';

const PAGE_SIZE = 12;
const flatten = (cats) => cats.flatMap((c) => [c, ...flatten(c.children ?? [])]);
export default function ProductsPage() {
  const [params, setParams] = useSearchParams();
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [data, setData] = useState({ items: [], total: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const lastTracked = useRef('');   // nhớ từ khóa đã gửi để không gửi lặp
  const addItem = useAddToCart();


  // Toàn bộ bộ lọc nằm trên URL -> nút Back/F5/chia sẻ link đều giữ nguyên bộ lọc
  const q = {
    keyword: params.get('q') ?? '',
    categoryId: params.get('category') ?? '',
    brandId: params.get('brand') ?? '',
    min: params.get('min') ?? '',
    max: params.get('max') ?? '',
    stock: params.get('stock') ?? '',
    sort: params.get('sort') ?? 'newest',
    view: params.get('view') === 'list' ? 'list' : 'grid',
    page: Math.max(1, Number(params.get('page')) || 1),
  };

  const KEY = { keyword: 'q', categoryId: 'category', brandId: 'brand', min: 'min', max: 'max', stock: 'stock', sort: 'sort', view: 'view', page: 'page' };
  const update = (patch, { keepPage = false } = {}) => {
    const next = new URLSearchParams(params);
    Object.entries(patch).forEach(([k, v]) => {
      if (v === '' || v == null || v === 'newest' && k === 'sort' || v === 'grid' && k === 'view' || v === 1 && k === 'page') next.delete(KEY[k]);
      else next.set(KEY[k], String(v));
    });
    if (!keepPage && !('page' in patch)) next.delete('page');
    setParams(next);
  };
  const clearAll = () => setParams(new URLSearchParams(q.keyword ? { q: q.keyword } : {}));

  useEffect(() => {
    getCategories().then(setCategories).catch(() => {});
    getBrands().then(setBrands).catch(() => {});
  }, []);

  const queryKey = params.toString();
  useEffect(() => {
    let cancelled = false;
    setLoading(true); setError('');
    listProducts({
      keyword: q.keyword, categoryId: q.categoryId, brandId: q.brandId, minPrice: q.min, maxPrice: q.max,
      stock: q.stock, sort: q.sort, page: q.page, size: PAGE_SIZE,
    })
      .then((r) => {
        if(cancelled) return;
        setData(r);
        const kw = q.keyword.trim();
        const noFilter = !q.categoryId && !q.brandId && !q.min && !q.max && !q.stock;
        if (kw && noFilter && q.page === 1 && lastTracked.current !== kw.toLowerCase()) {
          lastTracked.current = kw.toLowerCase();
          track('SEARCH', { query: kw, resultCount: r.total, source: 'search' });
        }
      })
      .catch((e) => !cancelled && setError(e.message || 'Không tải được sản phẩm'))
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queryKey, reloadKey]);

  const catName = useMemo(() => flatten(categories).find((c) => String(c.id) === q.categoryId)?.name, [categories, q.categoryId]);
  const brandName = brands.find((b) => String(b.id) === q.brandId)?.name;

  const chips = [];
  if (q.keyword) chips.push({ key: 'keyword', label: `Từ khóa: ${q.keyword}` });
  if (q.categoryId) chips.push({ key: 'categoryId', label: `Danh mục: ${catName ?? q.categoryId}` });
  if (q.brandId) chips.push({ key: 'brandId', label: `Thương hiệu: ${brandName ?? q.brandId}` });
  if (q.min || q.max) {
    const range = q.min && q.max ? `${formatPrice(q.min)} – ${formatPrice(q.max)}` : q.min ? `Từ ${formatPrice(q.min)}` : `Đến ${formatPrice(q.max)}`;
    chips.push({ key: 'price', label: `Khoảng giá: ${range}` });
  }
  if (q.stock) chips.push({ key: 'stock', label: q.stock === 'in' ? 'Còn hàng' : 'Hết hàng' });
  const removeChip = (k) => (k === 'price' ? update({ min: '', max: '' }) : update({ [k]: '' }));

  return (
    <div className="mx-auto max-w-container px-6 py-8">
      <Breadcrumb items={[{ label: 'Trang chủ', to: '/' }, { label: 'Sản phẩm' }]} />
      <div className="mt-4 flex items-baseline gap-3">
        <h1 className="text-3xl font-bold text-gray-900">Tất cả sản phẩm</h1>
        {loading ? <span className="h-5 w-24 animate-pulse rounded bg-gray-100" /> : <span className="text-sm text-gray-500">{data.total} sản phẩm</span>}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[260px_1fr]">
        <div className={`${showFilters ? 'block' : 'hidden'} lg:block`}>
          <FilterSidebar categories={categories} brands={brands} filters={q} onChange={(p) => update(p)} onClear={clearAll} />
        </div>

        <section className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => setShowFilters((v) => !v)}
              className="flex h-10 items-center gap-2 rounded-lg border border-gray-300 px-3 text-sm lg:hidden">
              <SlidersHorizontal size={16} /> Bộ lọc
            </button>
            {chips.map((c) => (
              <span key={c.key} className="flex items-center gap-1.5 rounded-full border border-green-200 bg-green-50 py-1 pl-3 pr-2 text-sm text-green-800">
                {c.label}
                <button type="button" onClick={() => removeChip(c.key)} aria-label={`Bỏ ${c.label}`} className="rounded-full p-0.5 hover:bg-green-100"><X size={14} /></button>
              </span>
            ))}
            {chips.length > 0 && (
              <button type="button" onClick={clearAll} className="text-sm font-medium text-green-700 hover:underline">Xóa tất cả</button>
            )}

            <div className="ml-auto flex items-center gap-2">
              <label className="relative flex h-10 items-center rounded-lg border border-gray-300 pl-3 pr-8 text-sm text-gray-500">
                Sắp xếp:&nbsp;
                <select value={q.sort} onChange={(e) => update({ sort: e.target.value })}
                  className="cursor-pointer appearance-none bg-transparent pr-1 font-medium text-gray-900 focus:outline-none">
                  {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                </select>
                <ChevronDown size={16} className="pointer-events-none absolute right-2.5" />
              </label>
              <div className="flex overflow-hidden rounded-lg border border-gray-300" role="group" aria-label="Kiểu hiển thị">
                {[['grid', LayoutGrid, 'Dạng lưới'], ['list', List, 'Dạng danh sách']].map(([v, Icon, label]) => (
                  <button key={v} type="button" aria-label={label} aria-pressed={q.view === v} onClick={() => update({ view: v }, { keepPage: true })}
                    className={`flex h-10 w-10 items-center justify-center ${q.view === v ? 'bg-green-50 text-green-700' : 'text-gray-500 hover:bg-gray-50'}`}>
                    <Icon size={18} />
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Đề xuất từ user tracking: chỉ ở trang 1, không tìm theo từ khóa, và khi danh sách đủ dài (tránh lặp lại sản phẩm) */}
          {!q.keyword && Number(q.page || 1) === 1 && !loading && data.total > 4 && (
            <MostViewedProducts key={q.categoryId} categoryId={q.categoryId} categoryName={catName} onAdd={(x) => addItem(x)} className="mt-4" />
          )}

          <div className="mt-4">
            {error ? (
              <div className="rounded-2xl border border-gray-200 py-16 text-center">
                <p className="text-gray-700">Không tải được sản phẩm: {error}</p>
                <button type="button" onClick={() => setReloadKey((k) => k + 1)} className="mt-4 h-10 rounded-lg bg-green-600 px-5 text-sm font-semibold text-white hover:bg-green-700">Thử lại</button>
              </div>
            ) : loading ? (
              <div className={q.view === 'list' ? 'space-y-4' : 'grid gap-4 sm:grid-cols-2 xl:grid-cols-3'}>
                {Array.from({ length: PAGE_SIZE }, (_, i) => <ProductCardSkeleton key={i} view={q.view} />)}
              </div>
            ) : data.items.length === 0 ? (
              <div className="flex flex-col items-center rounded-2xl border border-gray-200 px-6 py-20 text-center">
                <span className="flex h-24 w-24 items-center justify-center rounded-full bg-green-50 text-green-600"><SearchX size={40} strokeWidth={1.25} /></span>
                <h2 className="mt-6 text-xl font-semibold text-gray-900">Không có sản phẩm phù hợp</h2>
                <p className="mt-2 max-w-sm text-sm text-gray-600">Thử bỏ bớt bộ lọc hoặc mở rộng khoảng giá để xem thêm sản phẩm.</p>
                <button type="button" onClick={clearAll} className="mt-6 h-11 rounded-lg bg-green-600 px-6 text-sm font-semibold text-white hover:bg-green-700">Xóa bộ lọc</button>
              </div>
            ) : (
              <>
                <div className={q.view === 'list' ? 'space-y-4' : 'grid gap-4 sm:grid-cols-2 xl:grid-cols-3'}>
                  {data.items.map((p) => <ProductCard key={p.id} product={p} view={q.view} onAdd={(x) => addItem(x)} />)}
                </div>
                <Pagination page={q.page} totalPages={data.totalPages} total={data.total} size={PAGE_SIZE}
                  onChange={(n) => { update({ page: n }); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />
              </>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
