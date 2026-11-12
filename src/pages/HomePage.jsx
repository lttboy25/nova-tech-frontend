import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight, ChevronLeft, ChevronRight, Headphones,
  RotateCcw, ShieldCheck, Truck, Zap,
} from 'lucide-react';
import Button from '../components/Button';
import ProductCard, { ProductCardSkeleton } from '../components/product/ProductCard.jsx';
import ProductImage from '../components/product/ProductImage.jsx';
import { CategoryIcon } from '../utils/categoryIcon';
import { listCategories } from '../service/categoryService';
import { getBrands, listProducts } from '../service/productApi';
import useAddToCart from '../hooks/useAddToCart';

/* ------------------------------------------------------------------
   DỮ LIỆU THẬT từ BE:
   - Danh mục:     GET /categories  (public, có productCount)
   - Thương hiệu:  GET /brands      (BE yêu cầu đăng nhập -> khách chưa đăng nhập
                                     sẽ lấy tên hãng từ chính danh sách sản phẩm)
   - Sản phẩm:     GET /products    (public)
   Chỉ còn nội dung tĩnh: hero, gợi ý AI, cam kết, newsletter.
------------------------------------------------------------------- */
const MAX_CATEGORIES = 8;
const MAX_BRANDS = 10;
const FEATURED_SIZE = 8;
const NEW_SIZE = 10;

const QUICK_PROMPTS = ['Gaming dưới 25 triệu', 'Laptop văn phòng mỏng nhẹ', 'Setup góc làm việc'];

const COMMITMENTS = [
  { icon: ShieldCheck, title: 'Chính hãng 100%', desc: 'Nguồn gốc rõ ràng, bảo hành tại hãng' },
  { icon: Truck, title: 'Giao hàng nhanh', desc: 'Miễn phí cho đơn từ 2.000.000₫' },
  { icon: RotateCcw, title: 'Đổi trả 30 ngày', desc: 'Đổi mới nếu lỗi từ nhà sản xuất' },
  { icon: Headphones, title: 'Hỗ trợ 24/7', desc: 'Hotline 1900 0000, luôn sẵn sàng' },
];

function SectionTitle({ children, action }) {
  return (
    <div className="mb-6 flex items-end justify-between">
      <h2 className="text-[28px] font-semibold leading-9 text-gray-900">{children}</h2>
      {action}
    </div>
  );
}

function Hero() {
  return (
    <section className="relative overflow-hidden rounded-3xl bg-green-50 px-6 py-10 sm:px-12 lg:py-0">
      <div className="grid items-center gap-8 lg:min-h-[480px] lg:grid-cols-2">
        <div>
          <span className="inline-flex rounded-full border border-green-200 bg-white px-3 py-1 text-xs font-medium text-green-700">
            Mới • 2026
          </span>
          <h1 className="mt-5 max-w-md text-4xl font-semibold leading-[44px] text-gray-900 sm:text-[44px] sm:leading-[52px]">
            Công nghệ đỉnh cao, giá thông minh
          </h1>
          <p className="mt-4 max-w-md text-base leading-6 text-gray-600">
            Laptop, PC, màn hình và phụ kiện chính hãng với giá tốt mỗi ngày. Nhận tư vấn từ AI theo đúng ngân sách của bạn.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button as={Link} to="/products" size="l">Mua sắm ngay</Button>
            <Button as={Link} to="/ai-advisor" variant="secondary" size="l" icon={Zap}>Tư vấn với AI</Button>
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-[460px] py-6">
          <ProductImage kind="laptop" className="!bg-transparent" />
          <div className="absolute right-0 top-2 flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-medium shadow-pop">
            <ShieldCheck size={18} strokeWidth={1.5} className="text-green-600" /> Bảo hành 24 tháng
          </div>
          <div className="absolute bottom-2 left-0 flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-medium shadow-pop">
            <RotateCcw size={18} strokeWidth={1.5} className="text-green-600" /> Đổi trả 30 ngày
          </div>
        </div>
      </div>
    </section>
  );
}

function ErrorNote({ onRetry, children }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white px-4 py-10 text-center text-sm text-gray-600">
      {children}{' '}
      {onRetry && (
        <button type="button" onClick={onRetry} className="font-medium text-green-700 hover:text-green-800">Thử lại</button>
      )}
    </div>
  );
}

function CategoryGrid({ state, onRetry }) {
  const { loading, error, items } = state;
  return (
    <section>
      <SectionTitle>Mua sắm theo danh mục</SectionTitle>
      {error && !loading ? (
        <ErrorNote onRetry={onRetry}>Không tải được danh mục.</ErrorNote>
      ) : (
        <div className="no-scrollbar -mx-6 flex gap-4 overflow-x-auto px-6 lg:mx-0 lg:grid lg:grid-cols-8 lg:overflow-visible lg:px-0">
          {loading
            ? Array.from({ length: MAX_CATEGORIES }, (_, i) => (
                <div key={i} className="h-[138px] min-w-[120px] animate-pulse rounded-xl border border-gray-200 bg-gray-50" />
              ))
            : items.map((c) => (
                <Link
                  key={c.id}
                  to={`/products?category=${c.id}`}
                  className="flex min-w-[120px] flex-col items-center rounded-xl border border-gray-200 bg-white px-3 py-5 text-center shadow-card transition hover:border-green-200 hover:shadow-pop"
                >
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-green-50 text-green-700">
                    <CategoryIcon name={c.name} size={22} />
                  </span>
                  <span className="mt-3 text-sm font-medium text-gray-900">{c.name}</span>
                  {c.productCount != null && (
                    <span className="mt-0.5 text-xs text-gray-500">{c.productCount} sản phẩm</span>
                  )}
                </Link>
              ))}
        </div>
      )}
    </section>
  );
}

function BrandStrip({ brands, loading }) {
  if (!loading && brands.length === 0) return null;
  return (
    <section>
      <SectionTitle>Thương hiệu nổi bật</SectionTitle>
      <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4 rounded-xl border border-gray-200 bg-white px-8 py-7">
        {loading
          ? Array.from({ length: 6 }, (_, i) => <div key={i} className="h-5 w-20 animate-pulse rounded bg-gray-100" />)
          : brands.map((b) => (
              <Link
                key={b.id ?? b.name}
                to={b.id ? `/products?brand=${b.id}` : '/products'}
                title={b.name}
                className="text-base font-bold uppercase tracking-wider text-gray-400 transition-colors hover:text-green-600"
              >
                {b.logo ? (
                  <img src={b.logo} alt={b.name} loading="lazy" className="h-8 max-w-[110px] object-contain opacity-60 grayscale transition hover:opacity-100 hover:grayscale-0" />
                ) : (
                  b.name
                )}
              </Link>
            ))}
      </div>
    </section>
  );
}

function FeaturedProducts({ categories, onAdd, onProducts }) {
  // Tab "Tất cả" + tối đa 3 danh mục nhiều sản phẩm nhất
  const tabs = [
    { key: 'all', label: 'Tất cả', categoryId: '' },
    ...[...categories]
      .filter((c) => c.productCount !== 0)
      .sort((a, b) => (b.productCount ?? 0) - (a.productCount ?? 0))
      .slice(0, 3)
      .map((c) => ({ key: c.id, label: c.name, categoryId: c.id })),
  ];
  const [tab, setTab] = useState('all');
  const [state, setState] = useState({ loading: true, error: '', items: [] });
  const [reload, setReload] = useState(0);
  const active = tabs.find((t) => t.key === tab) ?? tabs[0];

  useEffect(() => {
    let cancelled = false;
    setState((s) => ({ ...s, loading: true, error: '' }));
    // BE chưa có cờ "nổi bật" -> lấy sản phẩm còn hàng, giá cao nhất; muốn tiêu chí khác thì đổi `sort` ở đây
    listProducts({ categoryId: active.categoryId, stock: 'in', sort: 'price-desc', page: 1, size: FEATURED_SIZE })
      .then((r) => {
        if (cancelled) return;
        setState({ loading: false, error: '', items: r.items });
        if (!active.categoryId) onProducts?.(r.items);
      })
      .catch((e) => !cancelled && setState({ loading: false, error: e.message || 'Không tải được sản phẩm.', items: [] }));
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active.categoryId, reload]);

  return (
    <section>
      <SectionTitle
        action={
          <Link to="/products" className="inline-flex items-center gap-1 text-sm font-medium text-green-700 hover:text-green-800">
            Xem tất cả <ArrowRight size={16} />
          </Link>
        }
      >
        Sản phẩm nổi bật
      </SectionTitle>
      <div className="no-scrollbar mb-6 flex gap-6 overflow-x-auto border-b border-gray-200">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`-mb-px shrink-0 border-b-2 pb-3 text-sm font-medium transition-colors ${
              active.key === t.key ? 'border-green-600 text-green-700' : 'border-transparent text-gray-600 hover:text-gray-900'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {state.error ? (
        <ErrorNote onRetry={() => setReload((n) => n + 1)}>{state.error}</ErrorNote>
      ) : state.loading ? (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: FEATURED_SIZE }, (_, i) => <ProductCardSkeleton key={i} />)}
        </div>
      ) : state.items.length === 0 ? (
        <ErrorNote>Chưa có sản phẩm trong mục này.</ErrorNote>
      ) : (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {state.items.map((p) => <ProductCard key={p.id} product={p} onAdd={onAdd} />)}
        </div>
      )}
    </section>
  );
}

function NewProducts({ state, onAdd, onRetry }) {
  const rail = useRef(null);
  const scroll = (dir) => rail.current?.scrollBy({ left: dir * 480, behavior: 'smooth' });
  const arrow = 'flex h-9 w-9 items-center justify-center rounded-full border border-gray-300 bg-white text-gray-700 hover:bg-gray-50';
  if (!state.loading && !state.error && state.items.length === 0) return null;
  return (
    <section>
      <SectionTitle
        action={
          <div className="flex gap-2">
            <button type="button" aria-label="Trước" onClick={() => scroll(-1)} className={arrow}><ChevronLeft size={18} /></button>
            <button type="button" aria-label="Sau" onClick={() => scroll(1)} className={arrow}><ChevronRight size={18} /></button>
          </div>
        }
      >
        Sản phẩm mới
      </SectionTitle>
      {state.error ? (
        <ErrorNote onRetry={onRetry}>{state.error}</ErrorNote>
      ) : (
        <div ref={rail} className="no-scrollbar flex snap-x gap-4 overflow-x-auto pb-2">
          {state.loading
            ? Array.from({ length: 5 }, (_, i) => (
                <div key={i} className="w-[220px] shrink-0"><ProductCardSkeleton /></div>
              ))
            : state.items.map((p) => (
                <ProductCard key={p.id} product={p} onAdd={onAdd} className="w-[220px] shrink-0 snap-start" />
              ))}
        </div>
      )}
    </section>
  );
}

function AiSuggest() {
  const navigate = useNavigate();
  const [text, setText] = useState('');
  const submit = (e) => {
    e.preventDefault();
    navigate('/ai-advisor', { state: { query: text.trim() } });
  };
  return (
    <section className="grid gap-6 rounded-2xl border border-green-200 bg-white p-6 lg:grid-cols-[1fr_auto] lg:gap-10 lg:p-8">
      <div className="flex gap-4">
        <span className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-full bg-green-50 text-green-600 sm:flex">
          <Zap size={24} strokeWidth={1.5} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium text-green-700">Gợi ý bởi AI</p>
          <h2 className="mt-1 text-2xl font-semibold text-gray-900">Không biết chọn gì? Hãy nói nhu cầu của bạn</h2>
          <form onSubmit={submit} className="mt-5 flex flex-col gap-3 sm:flex-row">
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Ví dụ: laptop học lập trình, ngân sách 20 triệu"
              className="h-12 min-w-0 flex-1 rounded-lg border border-gray-300 px-4 text-sm placeholder:text-gray-400 focus:border-green-600 focus:outline-none focus:ring-2 focus:ring-green-500/25"
            />
            <Button type="submit" size="l">Nhận gợi ý</Button>
          </form>
        </div>
      </div>
      <div className="lg:border-l lg:border-gray-200 lg:pl-10">
        <p className="mb-3 text-sm font-medium text-gray-900">Gợi ý nhanh</p>
        <div className="flex flex-wrap gap-2 lg:flex-col lg:items-start">
          {QUICK_PROMPTS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => setText(q)}
              className="rounded-full border border-green-200 bg-green-50 px-3.5 py-1.5 text-sm text-green-700 hover:bg-green-100"
            >
              {q}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

function Commitments() {
  return (
    <section className="grid overflow-hidden rounded-xl border border-gray-200 bg-white sm:grid-cols-2 lg:grid-cols-4 lg:divide-x lg:divide-gray-200">
      {COMMITMENTS.map(({ icon: Icon, title, desc }) => (
        <div key={title} className="flex items-start gap-3 p-5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-green-50 text-green-600">
            <Icon size={20} strokeWidth={1.5} />
          </span>
          <div>
            <p className="text-sm font-semibold text-gray-900">{title}</p>
            <p className="mt-0.5 text-xs leading-5 text-gray-600">{desc}</p>
          </div>
        </div>
      ))}
    </section>
  );
}

function Newsletter() {
  return (
    <section className="flex flex-col gap-6 rounded-2xl bg-green-700 px-8 py-10 text-white lg:flex-row lg:items-center lg:justify-between">
      <div>
        <h2 className="text-2xl font-semibold">Nhận ưu đãi và tin công nghệ mới nhất</h2>
        <p className="mt-1 text-sm text-green-100">Mỗi tuần một email, báo trước các đợt giảm giá và sản phẩm mới.</p>
      </div>
      <form onSubmit={(e) => e.preventDefault()} className="flex w-full gap-3 lg:max-w-md">
        <input
          type="email"
          placeholder="Email của bạn"
          className="h-12 min-w-0 flex-1 rounded-lg px-4 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-white/60"
        />
        <button type="submit" className="h-12 shrink-0 rounded-lg bg-white px-5 text-sm font-semibold text-green-700 hover:bg-green-50">
          Đăng ký
        </button>
      </form>
    </section>
  );
}

export default function HomePage() {
  const addItem = useAddToCart();
  const [cats, setCats] = useState({ loading: true, error: false, items: [] });
  const [brands, setBrands] = useState({ loading: true, items: [] });
  const [news, setNews] = useState({ loading: true, error: '', items: [] });
  const [catKey, setCatKey] = useState(0);
  const [newKey, setNewKey] = useState(0);
  const [productBrands, setProductBrands] = useState([]); // dự phòng khi /brands cần đăng nhập

  // Danh mục: chỉ lấy danh mục đang hiển thị; nếu BE không trả productCount thì đếm bằng /products
  useEffect(() => {
    let cancelled = false;
    setCats((s) => ({ ...s, loading: true, error: false }));
    (async () => {
      try {
        const all = (await listCategories()).filter((c) => c.id && c.status !== 'INACTIVE');
        const top = all.slice(0, MAX_CATEGORIES);
        const items = await Promise.all(
          top.map(async (c) => {
            if (c.productCount != null) return c;
            try {
              const r = await listProducts({ categoryId: c.id, size: 1 });
              return { ...c, productCount: r.total };
            } catch {
              return c;
            }
          })
        );
        // tab "Sản phẩm nổi bật" cần toàn bộ danh mục -> giữ cả danh sách đầy đủ
        if (!cancelled) setCats({ loading: false, error: false, items, all: all.map((c) => items.find((i) => i.id === c.id) ?? c) });
      } catch {
        if (!cancelled) setCats({ loading: false, error: true, items: [], all: [] });
      }
    })();
    return () => { cancelled = true; };
  }, [catKey]);

  // Thương hiệu: /brands cần JWT -> lỗi thì dùng hãng từ danh sách sản phẩm
  useEffect(() => {
    let cancelled = false;
    getBrands()
      .then((list) => {
        if (cancelled) return;
        const active = list.filter((b) => b.id && b.name && !/inactive/i.test(b.status ?? ''));
        setBrands({ loading: false, items: active.slice(0, MAX_BRANDS) });
      })
      .catch(() => !cancelled && setBrands({ loading: false, items: [] }));
    return () => { cancelled = true; };
  }, []);

  // Sản phẩm mới: mới tạo nhất, còn hàng
  useEffect(() => {
    let cancelled = false;
    setNews((s) => ({ ...s, loading: true, error: '' }));
    listProducts({ stock: 'in', sort: 'newest', page: 1, size: NEW_SIZE })
      .then((r) => !cancelled && setNews({ loading: false, error: '', items: r.items }))
      .catch((e) => !cancelled && setNews({ loading: false, error: e.message || 'Không tải được sản phẩm mới.', items: [] }));
    return () => { cancelled = true; };
  }, [newKey]);

  const brandList = brands.items.length
    ? brands.items
    : (() => {
        const seen = new Map();
        productBrands.forEach((p) => p.brand && !seen.has(p.brandId ?? p.brand) && seen.set(p.brandId ?? p.brand, { id: p.brandId, name: p.brand }));
        return [...seen.values()].slice(0, MAX_BRANDS);
      })();

  return (
    <div className="mx-auto max-w-container space-y-16 px-6 py-6 lg:space-y-20">
      <Hero />
      <CategoryGrid state={cats} onRetry={() => setCatKey((n) => n + 1)} />
      <BrandStrip brands={brandList} loading={brands.loading && productBrands.length === 0} />
      <FeaturedProducts categories={cats.all ?? []} onAdd={addItem} onProducts={setProductBrands} />
      <AiSuggest />
      <NewProducts state={news} onAdd={addItem} onRetry={() => setNewKey((n) => n + 1)} />
      <Commitments />
      <Newsletter />
    </div>
  );
}
