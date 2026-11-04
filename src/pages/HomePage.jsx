import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight, ChevronLeft, ChevronRight, Cpu, Headphones, Keyboard, Laptop,
  Monitor, Mouse, Plug, RotateCcw, Server, ShieldCheck, Truck, Zap,
} from 'lucide-react';
import Button from '../components/Button';
import ProductCard from '../components/product/ProductCard.jsx';
import ProductImage from '../components/product/ProductImage.jsx';

/* ------------------------------------------------------------------
   DỮ LIỆU TẠM (theo bộ thiết kế). BE hiện: /categories là public nhưng
   không trả id/số sản phẩm; /products cần đăng nhập và chưa có ảnh.
   Khi BE sẵn sàng -> thay các mảng này bằng dữ liệu gọi từ service.
------------------------------------------------------------------- */
const CATEGORIES = [
  { name: 'Laptop', count: 128, icon: Laptop },
  { name: 'PC & Máy tính bộ', count: 64, icon: Server },
  { name: 'Màn hình', count: 86, icon: Monitor },
  { name: 'Chuột', count: 72, icon: Mouse },
  { name: 'Bàn phím', count: 95, icon: Keyboard },
  { name: 'Tai nghe', count: 58, icon: Headphones },
  { name: 'Linh kiện', count: 210, icon: Cpu },
  { name: 'Phụ kiện', count: 143, icon: Plug },
];

const BRANDS = ['ASUS', 'Apple', 'DELL', 'logitech', 'KEYCHRON', 'SONY', 'SAMSUNG', 'LG', 'MSI', 'RAZER'];

const FEATURED = [
  { id: 1, name: 'ASUS ROG Strix G16 (G614)', brand: 'ASUS', price: 38990000, oldPrice: 42490000, badge: '-8%', kind: 'laptop', tab: 'Laptop' },
  { id: 2, name: 'MacBook Air M3 13 inch 16GB/512GB', brand: 'Apple', price: 31490000, kind: 'laptop', tab: 'Laptop' },
  { id: 3, name: 'Dell XPS 13 9340', brand: 'Dell', price: 35900000, badge: 'Mới', kind: 'laptop', tab: 'Laptop' },
  { id: 4, name: 'Logitech MX Master 3S', brand: 'Logitech', price: 2290000, oldPrice: 2590000, badge: '-12%', kind: 'mouse', tab: 'Phụ kiện' },
  { id: 5, name: 'Keychron K2 Pro', brand: 'Keychron', price: 2690000, kind: 'keyboard', tab: 'Phụ kiện' },
  { id: 6, name: 'Sony WH-1000XM5', brand: 'Sony', price: 7490000, kind: 'headphones', tab: 'Phụ kiện' },
  { id: 7, name: 'Samsung 990 PRO 1TB', brand: 'Samsung', price: 3590000, kind: 'ssd', tab: 'Phụ kiện' },
  { id: 8, name: 'LG UltraGear 27GP850', brand: 'LG', price: 6990000, kind: 'monitor', tab: 'Màn hình' },
];

const NEW_PRODUCTS = [
  { id: 9, name: 'MSI GeForce RTX 4060 Ventus', brand: 'MSI', price: 8990000, badge: 'Mới', kind: 'gpu' },
  { id: 10, name: 'Razer DeathAdder V3', brand: 'Razer', price: 1890000, badge: 'Mới', kind: 'mouse' },
  { id: 7, name: 'Samsung 990 PRO 1TB', brand: 'Samsung', price: 3590000, badge: 'Mới', kind: 'ssd' },
  { id: 5, name: 'Keychron K2 Pro', brand: 'Keychron', price: 2690000, badge: 'Mới', kind: 'keyboard' },
  { id: 6, name: 'Sony WH-1000XM5', brand: 'Sony', price: 7490000, badge: 'Mới', kind: 'headphones' },
];

const TABS = ['Tất cả', 'Laptop', 'Màn hình', 'Phụ kiện'];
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

function CategoryGrid() {
  return (
    <section>
      <SectionTitle>Mua sắm theo danh mục</SectionTitle>
      <div className="no-scrollbar -mx-6 flex gap-4 overflow-x-auto px-6 lg:mx-0 lg:grid lg:grid-cols-8 lg:overflow-visible lg:px-0">
        {CATEGORIES.map(({ name, count, icon: Icon }) => (
          <Link
            key={name}
            to="/products"
            className="flex min-w-[120px] flex-col items-center rounded-xl border border-gray-200 bg-white px-3 py-5 text-center shadow-card transition hover:border-green-200 hover:shadow-pop"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-green-50 text-green-700">
              <Icon size={22} strokeWidth={1.5} />
            </span>
            <span className="mt-3 text-sm font-medium text-gray-900">{name}</span>
            <span className="mt-0.5 text-xs text-gray-500">{count} sản phẩm</span>
          </Link>
        ))}
      </div>
    </section>
  );
}

function BrandStrip() {
  return (
    <section>
      <SectionTitle>Thương hiệu nổi bật</SectionTitle>
      <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4 rounded-xl border border-gray-200 bg-white px-8 py-7">
        {BRANDS.map((b) => (
          <Link key={b} to="/products" className="text-base font-bold tracking-wider text-gray-400 transition-colors hover:text-green-600">
            {b}
          </Link>
        ))}
      </div>
    </section>
  );
}

function FeaturedProducts() {
  const [tab, setTab] = useState('Tất cả');
  const items = tab === 'Tất cả' ? FEATURED : FEATURED.filter((p) => p.tab === tab);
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
      <div className="mb-6 flex gap-6 border-b border-gray-200">
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`-mb-px border-b-2 pb-3 text-sm font-medium transition-colors ${
              tab === t ? 'border-green-600 text-green-700' : 'border-transparent text-gray-600 hover:text-gray-900'
            }`}
          >
            {t}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {items.map((p) => <ProductCard key={p.id} product={p} />)}
      </div>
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

function NewProducts() {
  const rail = useRef(null);
  const scroll = (dir) => rail.current?.scrollBy({ left: dir * 480, behavior: 'smooth' });
  const arrow = 'flex h-9 w-9 items-center justify-center rounded-full border border-gray-300 bg-white text-gray-700 hover:bg-gray-50';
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
      <div ref={rail} className="no-scrollbar flex snap-x gap-4 overflow-x-auto pb-2">
        {NEW_PRODUCTS.map((p) => (
          <ProductCard key={p.id} product={p} className="w-[220px] shrink-0 snap-start" />
        ))}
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
  return (
    <div className="mx-auto max-w-container space-y-16 px-6 py-6 lg:space-y-20">
      <Hero />
      <CategoryGrid />
      <BrandStrip />
      <FeaturedProducts />
      <AiSuggest />
      <NewProducts />
      <Commitments />
      <Newsletter />
    </div>
  );
}
