import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
    ArrowRight, ChevronLeft, Lock, LogIn, ChevronRight, Headphones, ImageIcon, Laptop, Loader2,
    Monitor, RotateCcw, Send, ShieldCheck, ShoppingCart, Sparkles, Truck, Zap,
} from 'lucide-react';
import ProductCard, { ProductCardSkeleton } from '../components/product/ProductCard.jsx';
import { CategoryIcon } from '../utils/categoryIcon';
import { listCategories } from '../service/categoryService';
import { consultAi, getAiHistory, getBestSellers, getBrands, getProduct, listProducts } from '../service/productApi';
import useMostViewed from '../hooks/useMostViewed';
import { formatPrice } from '../utils/product';
import useAddToCart from '../hooks/useAddToCart';
import { useComingSoon } from '../context/ComingSoonContext';
import { useAuth } from '../hooks/useAuth';

/* ------------------------------------------------------------------
   DỮ LIỆU THẬT từ BE (giữ nguyên như bản cũ):
   - Danh mục:     GET /categories  (public, có productCount)
   - Thương hiệu:  GET /brands      (cần đăng nhập -> khách lấy tên hãng từ danh sách sản phẩm)
   - Sản phẩm:     GET /products    (public)
   Nội dung tĩnh: slideshow, câu chuyện thương hiệu, gợi ý AI, cam kết, newsletter.

   Font tiêu đề: thêm vào index.html (trong <head>):
   <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap" rel="stylesheet">
------------------------------------------------------------------- */
const MAX_CATEGORIES = 8;
const MAX_BRANDS = 8;
const FEATURED_SIZE = 8;
const NEW_SIZE = 4;
const MOST_VIEWED_SIZE = 4;
const SLIDE_INTERVAL = 5000;

/** Ảnh cho khối "Câu chuyện thương hiệu" — đặt đường dẫn ảnh thật (vd '/images/brand-story.jpg'); null = khung chờ */
const STORY_IMAGE = null;

/* Bảng màu thiết kế mới (xanh lá + trắng) */
// forest  #063B28  · deep #0B5D3F · primary #0B7A50 · mint #3DDC84
// mint-50 #E8F5EE  · surface #F4F8F5 · line #E3ECE6 · ink #13241C · muted #4A5E54
const display = "font-['Space_Grotesk',Inter,system-ui,sans-serif] tracking-[-0.02em]";

const QUICK_PROMPTS = ['Gaming dưới 25 triệu', 'Laptop văn phòng mỏng nhẹ', 'Setup góc làm việc'];

const COMMITMENTS = [
    { icon: ShieldCheck, title: 'Chính hãng 100%', desc: 'Nguồn gốc rõ ràng, bảo hành tại hãng' },
    { icon: Truck, title: 'Giao hàng nhanh', desc: 'Miễn phí cho đơn từ 2.000.000₫' },
    { icon: RotateCcw, title: 'Đổi trả 30 ngày', desc: 'Đổi mới nếu lỗi từ nhà sản xuất' },
    { icon: Headphones, title: 'Hỗ trợ 24/7', desc: 'Hotline 1900 0000, luôn sẵn sàng' },
];

const SLIDES = [
    {
        eyebrow: 'Mới • 2026',
        title: 'Công nghệ đỉnh cao, giá thông minh',
        body: 'Laptop, PC, màn hình và phụ kiện chính hãng với giá tốt mỗi ngày. Nhận tư vấn từ AI theo đúng ngân sách của bạn.',
        cta: { label: 'Mua sắm ngay', to: '/products' },
        secondary: { label: 'Tư vấn với AI', to: '/ai-advisor', ai: true },
        icon: Laptop,
        disc: 'bg-[#0B7A50]',
    },
    {
        eyebrow: 'Góc làm việc',
        title: 'Nâng cấp góc làm việc của bạn',
        body: 'Màn hình sắc nét, PC mạnh mẽ và phụ kiện công thái học — chọn đúng combo cho công việc mỗi ngày.',
        cta: { label: 'Xem sản phẩm', to: '/products' },
        secondary: { label: 'Tư vấn với AI', to: '/ai-advisor', ai: true },
        icon: Monitor,
        disc: 'bg-[#12935F]',
    },
    {
        eyebrow: 'Tư vấn bằng AI',
        title: 'Không biết chọn gì? Hỏi trợ lý AI',
        body: 'Cho AI biết ngân sách và nhu cầu, nhận gợi ý cấu hình phù hợp chỉ trong vài giây.',
        cta: { label: 'Tư vấn với AI', to: '/ai-advisor' },
        secondary: { label: 'Xem sản phẩm', to: '/products' },
        icon: Sparkles,
        disc: 'bg-[#0A6B47]',
    },
];

/* ------------------------------ Khối dùng chung ------------------------------ */

function Eyebrow({ children, className = 'text-[#0B7A50]' }) {
    return <p className={`text-xs font-semibold uppercase tracking-[0.14em] ${className}`}>{children}</p>;
}

function SectionTitle({ eyebrow, children, action, id }) {
    return (
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
            <div>
                {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
                <h2 id={id} className={`mt-2 text-[28px] font-bold leading-tight text-[#13241C] sm:text-4xl ${display}`}>
                    {children}
                </h2>
            </div>
            {action}
        </div>
    );
}

function SeeAll({ to = '/products', children = 'Xem tất cả' }) {
    return (
        <Link to={to} className="inline-flex items-center gap-1 text-[15px] font-semibold text-[#0B5D3F] hover:text-[#063B28]">
            {children} <ArrowRight size={16} aria-hidden="true" />
        </Link>
    );
}

function ErrorNote({ onRetry, children, dark = false }) {
    return (
        <div className={`rounded-2xl border px-4 py-10 text-center text-sm ${dark ? 'border-white/20 text-[#CDE6D7]' : 'border-[#E3ECE6] bg-white text-[#4A5E54]'}`}>
            {children}{' '}
            {onRetry && (
                <button type="button" onClick={onRetry} className="font-semibold text-[#0B7A50] hover:text-[#063B28]">Thử lại</button>
            )}
        </div>
    );
}

/* ------------------------------ Hero: slideshow + 2 ô phụ ------------------------------ */

function usePrefersReducedMotion() {
    const [reduced, setReduced] = useState(false);
    useEffect(() => {
        const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
        if (!mq) return undefined;
        setReduced(mq.matches);
        const on = (e) => setReduced(e.matches);
        mq.addEventListener?.('change', on);
        return () => mq.removeEventListener?.('change', on);
    }, []);
    return reduced;
}

function HeroSlideshow() {
    const [index, setIndex] = useState(0);
    const [paused, setPaused] = useState(false);
    const reduced = usePrefersReducedMotion();
    const count = SLIDES.length;
    const go = useCallback((i) => setIndex((i + count) % count), [count]);

    useEffect(() => {
        if (paused || reduced) return undefined;
        const t = setInterval(() => setIndex((i) => (i + 1) % count), SLIDE_INTERVAL);
        return () => clearInterval(t);
    }, [paused, reduced, count]);

    return (
        <div
            role="region"
            aria-roledescription="carousel"
            aria-label="Khuyến mãi nổi bật"
            className="relative grid min-h-[460px] overflow-hidden rounded-3xl bg-[#063B28]"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onFocus={() => setPaused(true)}
            onBlur={() => setPaused(false)}
        >
            {SLIDES.map((s, i) => {
                const active = i === index;
                const Icon = s.icon;
                return (
                    <div
                        key={s.title}
                        role="group"
                        aria-roledescription="slide"
                        aria-label={`${i + 1} / ${count}`}
                        aria-hidden={!active}
                        className={`grid items-center gap-6 px-6 pb-24 pt-10 transition-opacity duration-700 [grid-area:1/1] sm:px-14 lg:grid-cols-[1.1fr_1fr] ${
                            active ? 'opacity-100' : 'pointer-events-none opacity-0'
                        }`}
                    >
                        <div className="relative z-10 text-white">
              <span className="inline-flex rounded-full bg-white/15 px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-[#CFF5DE]">
                {s.eyebrow}
              </span>
                            <h1 className={`mt-5 max-w-[460px] text-[34px] font-bold leading-[1.08] sm:text-5xl ${display}`}>{s.title}</h1>
                            <p className="mt-4 max-w-[420px] text-base leading-relaxed text-[#D2EADB]">{s.body}</p>
                            <div className="mt-7 flex flex-wrap gap-3">
                                <Link
                                    to={s.cta.to}
                                    tabIndex={active ? 0 : -1}
                                    className="inline-flex min-h-12 items-center gap-2 rounded-full bg-[#3DDC84] px-6 text-[15px] font-bold text-[#063B28] transition hover:brightness-105"
                                >
                                    {s.cta.label} <ArrowRight size={16} aria-hidden="true" />
                                </Link>
                                <Link
                                    to={s.secondary.to}
                                    tabIndex={active ? 0 : -1}
                                    className="inline-flex min-h-12 items-center gap-2 rounded-full border-[1.5px] border-white/35 px-5 text-[15px] font-semibold text-white hover:bg-white/10"
                                >
                                    {s.secondary.ai && <Zap size={16} aria-hidden="true" />} {s.secondary.label}
                                </Link>
                            </div>
                        </div>
                        <div className="hidden justify-center lg:flex">
                            <div className={`flex aspect-square w-full max-w-[340px] items-center justify-center rounded-full text-white ${s.disc}`}>
                                <Icon size={150} strokeWidth={0.9} aria-hidden="true" />
                            </div>
                        </div>
                    </div>
                );
            })}

            <div className="absolute bottom-7 left-6 z-20 flex items-center gap-2 sm:left-14">
                {SLIDES.map((s, i) => (
                    <button
                        key={s.title}
                        type="button"
                        aria-label={`Đến slide ${i + 1}`}
                        aria-current={i === index}
                        onClick={() => go(i)}
                        className="flex h-6 items-center"
                    >
                        <span className={`block h-2 rounded-full transition-all ${i === index ? 'w-8 bg-[#3DDC84]' : 'w-2 bg-white/45'}`} />
                    </button>
                ))}
            </div>
            <div className="absolute bottom-5 right-6 z-20 flex gap-2.5">
                <button
                    type="button"
                    aria-label="Slide trước"
                    onClick={() => go(index - 1)}
                    className="flex h-11 w-11 items-center justify-center rounded-full border-[1.5px] border-white/35 bg-[#063B28]/40 text-white hover:bg-white/10"
                >
                    <ChevronLeft size={18} aria-hidden="true" />
                </button>
                <button
                    type="button"
                    aria-label="Slide tiếp"
                    onClick={() => go(index + 1)}
                    className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-[#063B28] hover:bg-[#E8F5EE]"
                >
                    <ChevronRight size={18} aria-hidden="true" />
                </button>
            </div>
        </div>
    );
}

function PromoTile({ to, eyebrow, title, cta, dark }) {
    return (
        <Link
            to={to}
            className={`group flex min-h-[200px] flex-col justify-between rounded-3xl p-7 transition hover:-translate-y-0.5 hover:shadow-[0_14px_32px_rgba(6,59,40,0.12)] ${
                dark ? 'bg-[#0B7A50] text-white' : 'bg-[#E8F5EE] text-[#063B28]'
            }`}
        >
            <div>
                <Eyebrow className={dark ? 'text-[#CFF5DE]' : 'text-[#0B7A50]'}>{eyebrow}</Eyebrow>
                <p className={`mt-2.5 text-[26px] font-bold leading-[1.15] ${display}`}>{title}</p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold">
        {cta} <ArrowRight size={16} className="transition group-hover:translate-x-0.5" aria-hidden="true" />
      </span>
        </Link>
    );
}

function Hero() {
    return (
        <section className="grid gap-5 lg:grid-cols-[2fr_1fr]">
            <HeroSlideshow />
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-1 lg:grid-rows-2">
                <PromoTile to="/ai-advisor" eyebrow="Tư vấn bằng AI" title="Chưa biết chọn gì? Hỏi trợ lý AI" cta="Bắt đầu trò chuyện" />
                <PromoTile to="/products" eyebrow="Chính hãng" title="Bảo hành 24 tháng, đổi trả 30 ngày" cta="Mua sắm ngay" dark />
            </div>
        </section>
    );
}

/* ------------------------------ Cam kết ------------------------------ */

function Commitments() {
    return (
        <section aria-label="Cam kết dịch vụ" className="grid overflow-hidden rounded-2xl border border-[#E3ECE6] bg-white sm:grid-cols-2 lg:grid-cols-4 lg:divide-x lg:divide-[#E3ECE6]">
            {COMMITMENTS.map(({ icon: Icon, title, desc }) => (
                <div key={title} className="flex items-center gap-3.5 px-6 py-5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#E8F5EE] text-[#0B7A50]">
            <Icon size={22} strokeWidth={1.8} aria-hidden="true" />
          </span>
                    <div>
                        <p className="text-[15px] font-semibold text-[#13241C]">{title}</p>
                        <p className="mt-0.5 text-[13px] leading-5 text-[#4A5E54]">{desc}</p>
                    </div>
                </div>
            ))}
        </section>
    );
}

/* ------------------------------ Danh mục ------------------------------ */

function CategoryGrid({ state, onRetry }) {
    const { loading, error, items } = state;
    return (
        <section aria-labelledby="home-cat">
            <SectionTitle id="home-cat" eyebrow="Danh mục" action={<SeeAll>Xem tất cả danh mục</SeeAll>}>
                Khám phá theo nhu cầu
            </SectionTitle>
            {error && !loading ? (
                <ErrorNote onRetry={onRetry}>Không tải được danh mục.</ErrorNote>
            ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {loading
                        ? Array.from({ length: MAX_CATEGORIES }, (_, i) => (
                            <div key={i} className="h-[108px] animate-pulse rounded-[20px] bg-[#F4F8F5]" />
                        ))
                        : items.map((c) => (
                            <Link
                                key={c.id}
                                to={`/categories/${c.id}`}
                                className="flex items-center gap-4 rounded-[20px] bg-[#F4F8F5] p-[22px] text-[#13241C] transition hover:-translate-y-0.5 hover:shadow-[0_14px_32px_rgba(6,59,40,0.10)]"
                            >
                  <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white text-[#0B7A50]">
                    <CategoryIcon name={c.name} size={30} />
                  </span>
                                <span className="min-w-0">
                    <span className="block truncate text-[17px] font-semibold">{c.name}</span>
                                    {c.productCount != null && (
                                        <span className="mt-1 block text-[13px] text-[#4A5E54]">{c.productCount} sản phẩm</span>
                                    )}
                  </span>
                            </Link>
                        ))}
                </div>
            )}
        </section>
    );
}

/* ------------------------------ Câu chuyện thương hiệu ------------------------------ */

const VALUES = [
    { title: 'Minh bạch', desc: 'Giá và cấu hình rõ ràng' },
    { title: 'Cá nhân hoá', desc: 'Gợi ý theo nhu cầu thật' },
    { title: 'Đồng hành', desc: 'Hỗ trợ sau khi mua' },
];

function BrandStory() {
    return (
        <section aria-labelledby="home-story" className="grid overflow-hidden rounded-[28px] bg-[#063B28] text-white lg:grid-cols-[1.05fr_1fr]">
            <div className="flex flex-col justify-center gap-5 px-7 py-12 sm:px-14 sm:py-16">
                <Eyebrow className="text-[#3DDC84]">Câu chuyện thương hiệu</Eyebrow>
                <h2 id="home-story" className={`text-[32px] font-bold leading-[1.1] sm:text-[42px] ${display}`}>
                    Công nghệ tốt nhất là công nghệ hợp với bạn.
                </h2>
                <p className="max-w-[520px] text-base leading-[1.7] text-[#CDE6D7]">
                    NOVATECH ra đời từ một câu hỏi đơn giản: vì sao chọn một chiếc laptop hay điện thoại lại khó đến vậy? Chúng tôi
                    kết hợp đội ngũ am hiểu sản phẩm với trợ lý AI để giúp mỗi khách hàng tìm đúng thiết bị cho công việc, học tập và
                    cuộc sống — minh bạch, nhanh chóng và không ép mua.
                </p>
                <div className="mt-2 grid gap-4 sm:grid-cols-3">
                    {VALUES.map((v) => (
                        <div key={v.title} className="border-t border-white/20 pt-3.5">
                            <p className={`text-lg font-semibold ${display}`}>{v.title}</p>
                            <p className="mt-1 text-sm leading-normal text-[#B9D8C6]">{v.desc}</p>
                        </div>
                    ))}
                </div>
                <Link
                    to="/about"
                    className="mt-2 inline-flex min-h-12 items-center gap-2 self-start rounded-full bg-white px-6 text-[15px] font-bold text-[#063B28] hover:bg-[#E8F5EE]"
                >
                    Về chúng tôi <ArrowRight size={16} aria-hidden="true" />
                </Link>
            </div>

            <div className="relative flex min-h-[360px] items-center justify-center bg-[#0B5D3F] p-6 sm:p-10">
                {STORY_IMAGE ? (
                    <img src={STORY_IMAGE} alt="Đội ngũ NOVATECH" className="h-full min-h-[340px] w-full rounded-[20px] object-cover" loading="lazy" />
                ) : (
                    <div className="flex h-full min-h-[300px] w-full flex-col items-center justify-center gap-3 rounded-[20px] border-[1.5px] border-dashed border-white/35 text-sm text-[#CDE6D7]">
                        <ImageIcon size={40} strokeWidth={1.5} aria-hidden="true" />
                        Ảnh đội ngũ / cửa hàng
                    </div>
                )}
                <div className="absolute bottom-6 left-6 max-w-[260px] rounded-2xl bg-white px-5 py-4 text-[#063B28] shadow-[0_12px_28px_rgba(0,0,0,0.18)]">
                    <Eyebrow>Sứ mệnh</Eyebrow>
                    <p className="mt-1.5 text-[15px] font-semibold leading-snug">Giúp mọi người chọn đúng công nghệ, ngay lần đầu.</p>
                </div>
            </div>
        </section>
    );
}

/* ------------------------------ Sản phẩm nổi bật (tab dạng viên thuốc) ------------------------------ */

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
        // Bán chạy nhất (GET /products/best-sellers, theo đơn chưa hủy trong 90 ngày), lọc theo tab danh mục.
        // Chưa đủ dữ liệu bán -> bù bằng sản phẩm còn hàng giá cao nhất (không hiện "Đã bán").
        const categoryId = active.categoryId || undefined;
        const load = getBestSellers({ days: 90, limit: FEATURED_SIZE, categoryId })
            .catch(() => [])
            .then(async (best) => {
                if (best.length >= FEATURED_SIZE) return best;
                const more = await listProducts({ categoryId: active.categoryId, stock: 'in', sort: 'price-desc', page: 1, size: FEATURED_SIZE * 2 })
                    .then((r) => r.items)
                    .catch((e) => { if (!best.length) throw e; return []; });
                const have = new Set(best.map((p) => String(p.id)));
                return [...best, ...more.filter((p) => !p.outOfStock && !have.has(String(p.id)))].slice(0, FEATURED_SIZE);
            });
        load
            .then((items) => {
                if (cancelled) return;
                setState({ loading: false, error: '', items });
                if (!active.categoryId) onProducts?.(items);
            })
            .catch((e) => !cancelled && setState({ loading: false, error: e.message || 'Không tải được sản phẩm.', items: [] }));
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [active.categoryId, reload]);

    return (
        <section aria-labelledby="home-featured">
            <SectionTitle
                id="home-featured"
                eyebrow="Sản phẩm nổi bật"
                action={
                    <div role="tablist" aria-label="Lọc sản phẩm" className="no-scrollbar flex max-w-full gap-1.5 overflow-x-auto rounded-full bg-[#F1F6F3] p-[5px]">
                        {tabs.map((t) => {
                            const on = active.key === t.key;
                            return (
                                <button
                                    key={t.key}
                                    type="button"
                                    role="tab"
                                    aria-selected={on}
                                    onClick={() => setTab(t.key)}
                                    className={`min-h-11 shrink-0 rounded-full px-[18px] text-sm font-semibold transition-colors ${
                                        on ? 'bg-[#063B28] text-white' : 'text-[#2E4A3C] hover:bg-white'
                                    }`}
                                >
                                    {t.label}
                                </button>
                            );
                        })}
                    </div>
                }
            >
                Bán chạy nhất
            </SectionTitle>

            {state.error ? (
                <ErrorNote onRetry={() => setReload((n) => n + 1)}>{state.error}</ErrorNote>
            ) : state.loading ? (
                <div className="grid grid-cols-2 gap-5 lg:grid-cols-4">
                    {Array.from({ length: FEATURED_SIZE }, (_, i) => <ProductCardSkeleton key={i} />)}
                </div>
            ) : state.items.length === 0 ? (
                <ErrorNote>Chưa có sản phẩm trong mục này.</ErrorNote>
            ) : (
                <div className="grid grid-cols-2 gap-5 lg:grid-cols-4">
                    {state.items.map((p) => <ProductCard key={p.id} product={p} onAdd={onAdd} showSold />)}
                </div>
            )}
            <div className="mt-6 flex justify-center">
                <SeeAll to={active.categoryId ? `/products?category=${active.categoryId}` : '/products'} />
            </div>
        </section>
    );
}

/* ------------------------------ Trợ lý AI ------------------------------ */

const AI_CONV_KEY = 'aiConversationId'; // dùng chung với trang /ai-advisor -> mở trang đầy đủ vẫn giữ ngữ cảnh
const AI_GREETING = 'Xin chào! Bạn đang tìm thiết bị cho nhu cầu gì? Hãy chọn một gợi ý hoặc nhập câu hỏi.';
const AI_MAX_PRODUCTS = 3;

/** POST /ai/consult -> { answer, productIds } (hàm consultAi trong service/productApi.js, tự gắn token) */
const consult = consultAi;

function getAiConversationId() {
    try {
        let id = sessionStorage.getItem(AI_CONV_KEY);
        if (!id) {
            id = crypto.randomUUID();
            sessionStorage.setItem(AI_CONV_KEY, id);
        }
        return id;
    } catch {
        return crypto.randomUUID();
    }
}

function AiProductRow({ p }) {
    return (
        <Link
            to={`/products/${p.id}`}
            className="flex items-center gap-3 rounded-xl border border-[#E3ECE6] bg-white p-2.5 transition hover:border-[#0B7A50]"
        >
            <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#F4F8F5]">
                {p.images?.[0] ? (
                    <img src={p.images[0]} alt="" className="h-full w-full object-contain" loading="lazy" />
                ) : (
                    <Laptop size={22} className="text-[#0B7A50]" aria-hidden="true" />
                )}
            </span>
            <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-[#13241C]">{p.name}</span>
                <span className="block text-sm font-semibold text-[#0B7A50]">{formatPrice(p.price)}</span>
            </span>
            <ArrowRight size={16} className="shrink-0 text-[#4A5E54]" aria-hidden="true" />
        </Link>
    );
}

/** Thẻ xác nhận các món AI vừa thêm vào giỏ */
function AiCartAdded({ items }) {
    return (
        <div className="flex flex-col gap-2 rounded-xl border border-[#BFE3CD] bg-[#E8F5EE] p-3 text-sm text-[#063B28]">
            <p className="inline-flex items-center gap-2 font-semibold">
                <ShoppingCart size={16} aria-hidden="true" /> Đã thêm vào giỏ hàng
            </p>
            <ul className="flex flex-col gap-1">
                {items.map((it) => (
                    <li key={`${it.productId}-${it.variantId ?? ''}`} className="break-words">
                        {it.quantity} × {it.name}{it.variantName ? ` (${it.variantName})` : ''}
                    </li>
                ))}
            </ul>
            <Link to="/cart" className="inline-flex items-center gap-1 self-start font-semibold text-[#0B5D3F] hover:text-[#063B28]">
                Xem giỏ hàng <ArrowRight size={14} aria-hidden="true" />
            </Link>
        </div>
    );
}

// Câu hỏi khách gõ khi chưa đăng nhập -> tự gửi sau khi đăng nhập xong và quay lại trang chủ
const AI_PENDING_KEY = 'aiPendingQuestion';

function AiSuggest() {
    const { isAuthenticated, loading: authLoading } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const [text, setText] = useState('');
    const [messages, setMessages] = useState([]); // { role: 'user' | 'ai', text, products?, error?, retry? }
    const [loading, setLoading] = useState(false);
    const convId = useRef(null);
    const inputRef = useRef(null);
    const listRef = useRef(null);

    // Cuộn khung chat xuống tin mới nhất (chỉ trong khung, không kéo cả trang)
    useEffect(() => {
        const el = listRef.current;
        if (el) el.scrollTop = el.scrollHeight;
    }, [messages, loading]);

    const ask = async (raw) => {
        const q = raw.trim();
        if (!q || loading) return;
        // Chưa đăng nhập: không gọi AI, nhắc đăng nhập ngay trong khung chat và giữ lại câu hỏi
        if (!isAuthenticated) {
            try { sessionStorage.setItem(AI_PENDING_KEY, q); } catch { /* bỏ qua */ }
            setText('');
            setMessages((m) => [...m.filter((x) => !x.error && !x.login), { role: 'user', text: q }, { role: 'ai', login: true }]);
            return;
        }
        if (!convId.current) convId.current = getAiConversationId();
        setText('');
        setMessages((m) => [...m.filter((x) => !x.error), { role: 'user', text: q }]);
        setLoading(true);
        try {
            const { answer, productIds, cartAdded } = await consult(q, convId.current);
            const results = await Promise.allSettled(productIds.slice(0, AI_MAX_PRODUCTS).map((id) => getProduct(id)));
            const products = results.filter((r) => r.status === 'fulfilled' && r.value).map((r) => r.value);
            setMessages((m) => [...m, { role: 'ai', text: answer || 'Mình chưa tìm được sản phẩm phù hợp, bạn mô tả thêm nhu cầu nhé.', products, cartAdded, more: productIds.length > AI_MAX_PRODUCTS }]);
        } catch (err) {
            setMessages((m) => [...m, { role: 'ai', error: err.message || 'Không kết nối được trợ lý AI.', retry: q }]);
        } finally {
            setLoading(false);
            inputRef.current?.focus();
        }
    };

    const submit = (e) => {
        e.preventDefault();
        ask(text);
    };

    const goLogin = () => navigate('/login', { state: { from: { pathname: '/', search: '', hash: '#home-ai' } } });

    // Tải lại trang: hiện lại hội thoại cũ (conversationId còn trong sessionStorage, lịch sử lưu ở server)
    useEffect(() => {
        if (authLoading || !isAuthenticated) return;
        let cid = null;
        try { cid = sessionStorage.getItem(AI_CONV_KEY); } catch { /* bỏ qua */ }
        if (!cid) return;
        convId.current = cid;
        let cancelled = false;
        (async () => {
            try {
                const history = await getAiHistory(cid);
                const restored = await Promise.all(history.map(async (h) => {
                    if (h.role === 'user') return { role: 'user', text: h.text };
                    const ids = h.productIds ?? [];
                    const results = await Promise.allSettled(ids.slice(0, AI_MAX_PRODUCTS).map((id) => getProduct(id)));
                    const products = results.filter((r) => r.status === 'fulfilled' && r.value).map((r) => r.value);
                    return { role: 'ai', text: h.text, products, more: ids.length > AI_MAX_PRODUCTS };
                }));
                // Đặt lịch sử lên trước các tin vừa gửi trong lúc đang tải (nếu có)
                if (!cancelled && restored.length) setMessages((m) => [...restored, ...m]);
            } catch { /* không tải được lịch sử -> bắt đầu khung chat trống như cũ */ }
        })();
        return () => { cancelled = true; };
    }, [isAuthenticated, authLoading]);

    // Vừa đăng nhập xong và có câu hỏi đang chờ -> cuộn tới khung chat và gửi luôn
    useEffect(() => {
        if (authLoading || !isAuthenticated) return;
        let pending = null;
        try { pending = sessionStorage.getItem(AI_PENDING_KEY); sessionStorage.removeItem(AI_PENDING_KEY); } catch { /* bỏ qua */ }
        if (!pending) return;
        setMessages((m) => m.filter((x) => !x.login && !(x.role === 'user' && x.text === pending)));
        document.getElementById('home-ai')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        ask(pending);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isAuthenticated, authLoading]);

    return (
        <section aria-labelledby="home-ai" className="grid items-center gap-10 rounded-[28px] bg-[#E8F5EE] p-6 sm:p-10 lg:grid-cols-[1fr_1.1fr] lg:gap-12 lg:p-14">
            <div className="flex flex-col gap-4">
                <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#0B7A50]">
                    <Sparkles size={16} aria-hidden="true" /> Gợi ý bởi AI
                </p>
                <h2 id="home-ai" className={`text-[32px] font-bold leading-[1.1] text-[#063B28] sm:text-[40px] ${display}`}>
                    Kể nhu cầu, nhận gợi ý trong vài giây.
                </h2>
                <p className="text-base leading-[1.7] text-[#2E4A3C]">
                    Cho trợ lý biết ngân sách, mục đích sử dụng và thói quen của bạn. AI so sánh cấu hình, giải thích ưu nhược điểm và
                    đề xuất sản phẩm đang có tại NOVATECH.
                </p>
                <div className="flex flex-wrap gap-2.5">
                    {QUICK_PROMPTS.map((q) => (
                        <button
                            key={q}
                            type="button"
                            disabled={loading}
                            onClick={() => ask(q)}
                            className="min-h-11 rounded-full border border-[#BFE3CD] bg-white px-4 text-sm font-medium text-[#063B28] hover:bg-[#DDF3E6] disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {q}
                        </button>
                    ))}
                </div>
                {!authLoading && !isAuthenticated && (
                    <p className="inline-flex items-center gap-2 text-sm text-[#4A5E54]">
                        <Lock size={14} aria-hidden="true" /> Đăng nhập để sử dụng trợ lý AI.{' '}
                        <button type="button" onClick={goLogin} className="font-semibold text-[#0B5D3F] underline-offset-2 hover:underline">Đăng nhập ngay</button>
                    </p>
                )}
            </div>

            <div className="overflow-hidden rounded-[22px] bg-white shadow-[0_20px_48px_rgba(6,59,40,0.12)]">
                <div className="flex items-center gap-3 border-b border-[#E3ECE6] px-5 py-4">
                    <span aria-hidden="true" className="flex h-9 w-9 items-center justify-center rounded-full bg-[#0B7A50] text-white">
                        <Zap size={18} />
                    </span>
                    <div className="min-w-0 flex-1">
                        <p className="text-[15px] font-semibold text-[#13241C]">Trợ lý NOVATECH</p>
                        <p className={`text-xs ${isAuthenticated ? 'text-[#2E7D57]' : 'text-[#8A6D1F]'}`}>
                            {!isAuthenticated ? 'Đăng nhập để bắt đầu tư vấn' : loading ? 'Đang trả lời...' : 'Sẵn sàng tư vấn'}
                        </p>
                    </div>
                    {!isAuthenticated && (
                        <button type="button" onClick={goLogin} className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#E8F5EE] px-3 py-1.5 text-xs font-semibold text-[#0B5D3F] hover:bg-[#DDF3E6]">
                            <LogIn size={14} aria-hidden="true" /> Đăng nhập
                        </button>
                    )}
                    {isAuthenticated && messages.length > 0 && (
                        <Link to="/ai-advisor" className="shrink-0 text-xs font-semibold text-[#0B5D3F] hover:text-[#063B28]">
                            Mở rộng
                        </Link>
                    )}
                </div>

                <div ref={listRef} className="flex h-[340px] flex-col gap-3 overflow-y-auto bg-[#FAFCFB] p-5" aria-live="polite">
                    <p className="max-w-[85%] self-start rounded-2xl rounded-bl-[4px] bg-[#F1F6F3] px-4 py-3 text-sm leading-relaxed text-[#13241C]">
                        {AI_GREETING}
                    </p>
                    {messages.map((m, i) =>
                        m.role === 'user' ? (
                            <p key={i} className="max-w-[85%] self-end whitespace-pre-line break-words rounded-2xl rounded-br-[4px] bg-[#0B7A50] px-4 py-3 text-sm leading-relaxed text-white">
                                {m.text}
                            </p>
                        ) : m.login ? (
                            <div key={i} data-testid="ai-login-required" className="flex max-w-[92%] flex-col gap-3 self-start rounded-2xl rounded-bl-[4px] border border-[#BFE3CD] bg-white px-4 py-3.5 text-sm text-[#13241C]">
                                <p className="flex gap-2 leading-relaxed">
                                    <Lock size={16} className="mt-0.5 shrink-0 text-[#0B7A50]" aria-hidden="true" />
                                    <span>
                                        Bạn cần <strong>đăng nhập</strong> để trò chuyện với trợ lý AI. Câu hỏi của bạn sẽ được gửi
                                        ngay sau khi đăng nhập.
                                    </span>
                                </p>
                                <div className="flex flex-wrap gap-2">
                                    <button type="button" onClick={goLogin} className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-[#0B7A50] px-4 text-sm font-semibold text-white hover:bg-[#0B5D3F]">
                                        <LogIn size={15} aria-hidden="true" /> Đăng nhập
                                    </button>
                                    <Link to="/register" className="inline-flex min-h-10 items-center rounded-full border border-[#CFE0D6] px-4 text-sm font-semibold text-[#063B28] hover:bg-[#F1F6F3]">
                                        Tạo tài khoản
                                    </Link>
                                </div>
                            </div>
                        ) : m.error ? (
                            <div key={i} role="alert" className="max-w-[85%] self-start rounded-2xl rounded-bl-[4px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                                {m.error}{' '}
                                <button type="button" onClick={() => ask(m.retry)} className="inline-flex items-center gap-1 font-semibold underline">
                                    <RotateCcw size={14} aria-hidden="true" /> Thử lại
                                </button>
                            </div>
                        ) : (
                            <div key={i} className="flex max-w-[92%] flex-col gap-2 self-start">
                                <p className="whitespace-pre-line rounded-2xl rounded-bl-[4px] bg-[#F1F6F3] px-4 py-3 text-sm leading-relaxed text-[#13241C]">
                                    {m.text}
                                </p>
                                {m.cartAdded?.length > 0 && <AiCartAdded items={m.cartAdded} />}
                                {m.products?.map((p) => <AiProductRow key={p.id} p={p} />)}
                                {m.more && (
                                    <Link to="/ai-advisor" className="text-xs font-semibold text-[#0B5D3F] hover:text-[#063B28]">
                                        Xem thêm gợi ý ở trang tư vấn →
                                    </Link>
                                )}
                            </div>
                        )
                    )}
                    {loading && (
                        <p className="inline-flex items-center gap-2 self-start rounded-2xl rounded-bl-[4px] bg-[#F1F6F3] px-4 py-3 text-sm text-[#4A5E54]">
                            <Loader2 size={16} className="animate-spin" aria-hidden="true" /> Đang phân tích nhu cầu của bạn...
                        </p>
                    )}
                </div>

                <form onSubmit={submit} className="flex gap-2.5 border-t border-[#E3ECE6] px-4 py-3.5">
                    <label htmlFor="home-ai-input" className="sr-only">Nhập nhu cầu của bạn</label>
                    <input
                        id="home-ai-input"
                        ref={inputRef}
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                        disabled={loading}
                        maxLength={2000}
                        placeholder="Ví dụ: laptop học lập trình, ngân sách 20 triệu"
                        className="h-12 min-w-0 flex-1 rounded-xl border border-[#CFE0D6] px-3.5 text-sm text-[#13241C] placeholder:text-gray-400 focus:border-[#0B7A50] focus:outline-none focus:ring-2 focus:ring-[#3DDC84]/40 disabled:bg-[#F4F8F5]"
                    />
                    <button
                        type="submit"
                        aria-label="Gửi"
                        disabled={loading || !text.trim()}
                        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#0B7A50] text-white hover:bg-[#0B5D3F] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {loading ? <Loader2 size={18} className="animate-spin" aria-hidden="true" /> : <Send size={18} aria-hidden="true" />}
                    </button>
                </form>
            </div>
        </section>
    );
}

/* ------------------------------ Thương hiệu ------------------------------ */

function BrandStrip({ brands, loading }) {
    if (!loading && brands.length === 0) return null;
    return (
        <section aria-labelledby="home-brands">
            <h2 id="home-brands" className="mb-5 text-center text-[13px] font-semibold uppercase tracking-[0.14em] text-[#4A5E54]">
                Thương hiệu đồng hành
            </h2>
            <div className="grid grid-cols-2 border-y border-[#E3ECE6] sm:grid-cols-4 lg:grid-cols-8">
                {loading
                    ? Array.from({ length: 8 }, (_, i) => (
                        <div key={i} className="flex h-[78px] items-center justify-center">
                            <span className="h-5 w-20 animate-pulse rounded bg-[#F1F6F3]" />
                        </div>
                    ))
                    : brands.map((b) => (
                        <Link
                            key={b.id ?? b.name}
                            to={b.id ? `/brands/${b.id}` : '/products'}
                            title={b.name}
                            className={`flex h-[78px] items-center justify-center px-3 text-xl font-semibold text-[#3A4D43] transition-colors hover:text-[#0B7A50] ${display}`}
                        >
                            {b.logo ? (
                                <img src={b.logo} alt={b.name} loading="lazy" className="h-8 max-w-[110px] object-contain opacity-70 grayscale transition hover:opacity-100 hover:grayscale-0" />
                            ) : (
                                b.name
                            )}
                        </Link>
                    ))}
            </div>
        </section>
    );
}

/* ------------------------------ Được quan tâm nhất (user tracking, xếp theo điểm) ------------------------------ */

function MostViewed({ onAdd }) {
    const { loading, items } = useMostViewed({ days: 30, limit: MOST_VIEWED_SIZE });
    const viewed = items.filter((p) => p.score > 0);
    // Chưa có ai quan tâm -> ẩn khối (không lặp lại sản phẩm của các khối khác)
    if (!loading && viewed.length === 0) return null;
    return (
        <section aria-labelledby="home-most-viewed">
            <SectionTitle id="home-most-viewed" eyebrow="Khách hàng quan tâm · 30 ngày qua" action={<SeeAll />}>
                Được quan tâm nhất
            </SectionTitle>
            <div className="grid grid-cols-2 gap-5 lg:grid-cols-4">
                {loading
                    ? Array.from({ length: MOST_VIEWED_SIZE }, (_, i) => <ProductCardSkeleton key={i} />)
                    : viewed.map((p) => <ProductCard key={p.id} product={p} onAdd={onAdd} showViews />)}
            </div>
        </section>
    );
}

/* ------------------------------ Sản phẩm mới (bố cục bento) ------------------------------ */

function NewProducts({ state, onAdd, onRetry }) {
    if (!state.loading && !state.error && state.items.length === 0) return null;
    return (
        <section aria-labelledby="home-new">
            <SectionTitle id="home-new" eyebrow="Hàng mới về" action={<SeeAll to="/products?sort=newest" />}>
                Vừa cập bến NOVATECH
            </SectionTitle>
            <div className="grid gap-5 lg:grid-cols-2">
                <div className="relative flex min-h-[320px] flex-col justify-between overflow-hidden rounded-3xl bg-[#0B5D3F] p-8 text-white sm:p-9">
                    <div className="relative z-10">
                        <span className="rounded-full bg-[#3DDC84] px-2.5 py-1 text-xs font-bold text-[#063B28]">MỚI</span>
                        <h3 className={`mt-4 max-w-[340px] text-[30px] font-bold leading-[1.1] sm:text-[32px] ${display}`}>
                            Sản phẩm vừa lên kệ tuần này
                        </h3>
                        <p className="mt-2 max-w-[340px] text-[15px] leading-relaxed text-[#CDE6D7]">
                            Cập nhật liên tục những mẫu laptop, PC, màn hình và phụ kiện mới nhất từ các thương hiệu chính hãng.
                        </p>
                    </div>
                    <Link
                        to="/products?sort=newest"
                        className="relative z-10 mt-8 inline-flex min-h-12 items-center gap-2 self-start rounded-full bg-white px-5 text-sm font-semibold text-[#063B28] hover:bg-[#E8F5EE]"
                    >
                        Khám phá hàng mới <ArrowRight size={16} aria-hidden="true" />
                    </Link>
                    <Laptop size={300} strokeWidth={0.6} aria-hidden="true" className="absolute -right-8 top-14 text-[#3DDC84] opacity-50" />
                </div>

                {state.error ? (
                    <ErrorNote onRetry={onRetry}>{state.error}</ErrorNote>
                ) : (
                    <div className="grid grid-cols-2 gap-5">
                        {state.loading
                            ? Array.from({ length: NEW_SIZE }, (_, i) => <ProductCardSkeleton key={i} />)
                            : state.items.map((p) => <ProductCard key={p.id} product={p} onAdd={onAdd} />)}
                    </div>
                )}
            </div>
        </section>
    );
}

/* ------------------------------ Newsletter ------------------------------ */

function Newsletter() {
    const comingSoon = useComingSoon();
    return (
        <section aria-labelledby="home-newsletter" className="flex flex-col gap-6 rounded-3xl border border-[#E3ECE6] px-7 py-10 sm:px-12 lg:flex-row lg:items-center lg:justify-between">
            <div>
                <h2 id="home-newsletter" className={`text-[28px] font-bold text-[#063B28] ${display}`}>Nhận ưu đãi sớm nhất</h2>
                <p className="mt-2 text-[15px] leading-relaxed text-[#4A5E54]">Mỗi tuần một email, báo trước các đợt giảm giá và sản phẩm mới.</p>
            </div>
            <form onSubmit={(e) => { e.preventDefault(); comingSoon('Nhận ưu đãi qua email'); }} className="flex w-full flex-wrap gap-2.5 lg:max-w-[460px]">
                <label htmlFor="home-email" className="sr-only">Email của bạn</label>
                <input
                    id="home-email"
                    type="email"
                    placeholder="Email của bạn"
                    className="h-12 min-w-0 flex-[1_1_240px] rounded-full border-[1.5px] border-[#CFE0D6] px-5 text-[15px] text-[#13241C] placeholder:text-gray-400 focus:border-[#0B7A50] focus:outline-none focus:ring-2 focus:ring-[#3DDC84]/40"
                />
                <button type="submit" className="h-12 shrink-0 rounded-full bg-[#063B28] px-7 text-[15px] font-semibold text-white hover:bg-[#0B5D3F]">
                    Đăng ký
                </button>
            </form>
        </section>
    );
}

/* ------------------------------ Trang ------------------------------ */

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
        <div className="mx-auto max-w-container space-y-16 px-6 py-6 font-[Inter,system-ui,sans-serif] text-[#13241C] lg:space-y-20">
            <div className="space-y-6">
                <Hero />
                <Commitments />
            </div>
            <CategoryGrid state={cats} onRetry={() => setCatKey((n) => n + 1)} />
            <BrandStory />
            <FeaturedProducts categories={cats.all ?? []} onAdd={addItem} onProducts={setProductBrands} />
            <MostViewed onAdd={addItem} />
            <AiSuggest />
            <BrandStrip brands={brandList} loading={brands.loading && productBrands.length === 0} />
            <NewProducts state={news} onAdd={addItem} onRetry={() => setNewKey((n) => n + 1)} />
            <Newsletter />
        </div>
    );
}