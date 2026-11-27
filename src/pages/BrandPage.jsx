import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { ChevronDown, PackageSearch, ShieldCheck } from 'lucide-react';
import Breadcrumb from '../components/product/Breadcrumb';
import ProductCard, { ProductCardSkeleton } from '../components/product/ProductCard';
import Pagination from '../components/product/Pagination';
import Button from '../components/Button';
import { SORTS, getBrandById, getCategories, listProducts } from '../service/productApi';
import NotFoundPage from './NotFoundPage';
import useAddToCart from '../hooks/useAddToCart';


const PAGE_SIZE = 8;

function BrandHero({ name, logo, description, total, loading }) {
    return (
        <section className="flex flex-col items-start gap-6 rounded-2xl border border-gray-200 bg-white p-6 sm:flex-row sm:items-center sm:gap-8 sm:px-10 sm:py-8">
            <div className="flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden rounded-full border border-gray-200 bg-gray-50 p-4">
                {logo ? (
                    <img src={logo} alt={name} className="max-h-full max-w-full object-contain" />
                ) : (
                    <span className="break-words text-center text-lg font-extrabold uppercase tracking-wider text-gray-700">
            {name}
          </span>
                )}
            </div>

            <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-3">
                    {loading && !name ? (
                        <span className="h-12 w-40 animate-pulse rounded bg-gray-100" />
                    ) : (
                        <h1 className="text-4xl font-bold leading-tight text-gray-900 sm:text-5xl">{name}</h1>
                    )}
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-green-50 px-3 py-1 text-xs font-medium text-green-700">
            <ShieldCheck size={14} strokeWidth={1.75} /> Đối tác chính hãng
          </span>
                </div>
                {description && (
                    <p className="mt-3 max-w-2xl text-base leading-6 text-gray-600">{description}</p>
                )}
            </div>

            <div className="flex flex-col items-center sm:self-stretch sm:justify-center sm:border-l sm:border-gray-200 sm:pl-10 sm:pr-4">
                {loading ? (
                    <span className="h-9 w-12 animate-pulse rounded bg-gray-100" />
                ) : (
                    <span className="text-4xl font-bold text-green-700">{total}</span>
                )}
                <span className="mt-1 text-sm text-gray-500">sản phẩm</span>
            </div>
        </section>
    );
}

function CategoryTabs({ tabs, active, loading, onChange }) {
    if (loading) {
        return (
            <div className="flex gap-3">
                {Array.from({ length: 4 }, (_, i) => (
                    <div key={i} className="h-11 w-28 animate-pulse rounded-full bg-gray-100" />
                ))}
            </div>
        );
    }
    return (
        <div className="no-scrollbar flex gap-3 overflow-x-auto">
            {tabs.map((t) => {
                const on = String(active) === String(t.key);
                return (
                    <button
                        key={t.key || 'all'}
                        type="button"
                        onClick={() => onChange(t.key)}
                        className={`flex h-11 shrink-0 items-center gap-2 rounded-full border px-5 text-sm transition-colors ${
                            on
                                ? 'border-green-600 bg-green-600 font-medium text-white'
                                : 'border-gray-200 bg-white text-gray-800 hover:border-green-600 hover:text-green-700'
                        }`}
                    >
                        {t.label}
                        <span className={`text-xs ${on ? 'text-green-100' : 'text-gray-400'}`}>{t.count}</span>
                    </button>
                );
            })}
        </div>
    );
}

export default function BrandPage() {
    const { id } = useParams();
    const [params, setParams] = useSearchParams();
    const addItem = useAddToCart();

    const categoryId = params.get('category') ?? '';
    const sort = params.get('sort') ?? 'newest';
    const page = Math.max(1, Number(params.get('page')) || 1);

    const [brandInfo, setBrandInfo] = useState(null); // từ /brands (có thể null với khách)
    const [brandState, setBrandState] = useState('loading'); // loading | ok | notfound | inactive | unknown
    const [seenName, setSeenName] = useState('');     // tên hãng suy ra từ sản phẩm
    const [categories, setCategories] = useState([]);
    const [counts, setCounts] = useState({ loading: true, all: 0, byCat: {} });
    const [data, setData] = useState({ items: [], total: 0, totalPages: 0 });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [reloadKey, setReloadKey] = useState(0);

    const update = (patch) => {
        const next = new URLSearchParams(params);
        Object.entries(patch).forEach(([k, v]) => {
            if (v === '' || v == null || (k === 'sort' && v === 'newest') || (k === 'page' && v === 1)) next.delete(k);
            else next.set(k, String(v));
        });
        if (!('page' in patch)) next.delete('page'); // đổi danh mục / sắp xếp -> về trang 1
        setParams(next);
    };

    // Thông tin hãng + danh sách danh mục
    useEffect(() => {
        setBrandInfo(null);
        setSeenName('');
        setBrandState('loading');
        getBrandById(id)
            .then((b) => {
                setBrandInfo(b);
                if (!b) setBrandState('notfound');
                else if (b.status && b.status !== 'ACTIVE') setBrandState('inactive');
                else setBrandState('ok');
            })
            .catch(() => setBrandState('unknown')); // không tải được thông tin hãng: vẫn hiện sản phẩm như cũ
        getCategories().then(setCategories).catch(() => {});
    }, [id]);

    // Số sản phẩm của hãng: tổng + theo từng danh mục (chỉ hiện tab có hàng)
    useEffect(() => {
        let cancelled = false;
        setCounts((c) => ({ ...c, loading: true }));
        (async () => {
            try {
                const all = await listProducts({ brandId: id, size: 1 });
                const pairs = await Promise.all(
                    categories.map((c) =>
                        listProducts({ brandId: id, categoryId: c.id, size: 1 })
                            .then((r) => [c.id, r.total])
                            .catch(() => [c.id, 0])
                    )
                );
                if (!cancelled) setCounts({ loading: false, all: all.total, byCat: Object.fromEntries(pairs) });
            } catch {
                if (!cancelled) setCounts({ loading: false, all: 0, byCat: {} });
            }
        })();
        return () => { cancelled = true; };
    }, [id, categories]);

    // Danh sách sản phẩm
    useEffect(() => {
        let cancelled = false;
        setLoading(true);
        setError('');
        listProducts({ brandId: id, categoryId, sort, page, size: PAGE_SIZE })
            .then((r) => {
                if (cancelled) return;
                setData(r);
                if (r.items[0]?.brand) setSeenName(r.items[0].brand);
            })
            .catch((e) => !cancelled && setError(e.message || 'Không tải được sản phẩm'))
            .finally(() => !cancelled && setLoading(false));
        return () => { cancelled = true; };
    }, [id, categoryId, sort, page, reloadKey]);

    const name = brandInfo?.name || seenName;
    const description =
        brandInfo?.description || (name ? `NOVATECH phân phối chính hãng sản phẩm ${name}, bảo hành đầy đủ.` : '');

    const tabs = [
        { key: '', label: 'Tất cả', count: counts.all },
        ...categories
            .filter((c) => (counts.byCat[c.id] ?? 0) > 0)
            .map((c) => ({ key: c.id, label: c.name, count: counts.byCat[c.id] })),
    ];

    if (brandState === 'notfound') {
        return <NotFoundPage title="Không tìm thấy thương hiệu" message="Thương hiệu này không tồn tại hoặc đã bị xóa." />;
    }
    if (brandState === 'inactive') {
        return <NotFoundPage title="Thương hiệu không khả dụng" message="Thương hiệu này hiện đã ngừng kinh doanh trên NOVATECH." />;
    }

    return (
        <div className="mx-auto max-w-container px-6 py-8">
            <Breadcrumb
                items={[
                    { label: 'Trang chủ', to: '/' },
                    { label: 'Thương hiệu', to: '/products' },
                    { label: name || '...' },
                ]}
            />

            <div className="mt-6">
                <BrandHero name={name} logo={brandInfo?.logo} description={description} total={counts.all} loading={counts.loading} />
            </div>

            <div className="mt-6">
                <CategoryTabs tabs={tabs} active={categoryId} loading={counts.loading} onChange={(k) => update({ category: k })} />
            </div>

            <div className="mt-8 flex items-center justify-between">
                {loading ? (
                    <span className="h-5 w-24 animate-pulse rounded bg-gray-100" />
                ) : (
                    <span className="text-sm text-gray-600">{data.total} sản phẩm</span>
                )}
                <label className="relative flex h-10 items-center rounded-lg border border-gray-300 pl-3 pr-8 text-sm text-gray-500">
                    Sắp xếp:&nbsp;
                    <select
                        value={sort}
                        onChange={(e) => update({ sort: e.target.value })}
                        className="cursor-pointer appearance-none bg-transparent pr-1 font-medium text-gray-900 focus:outline-none"
                    >
                        {SORTS.map((s) => (
                            <option key={s.value} value={s.value}>{s.label}</option>
                        ))}
                    </select>
                    <ChevronDown size={16} className="pointer-events-none absolute right-2.5" />
                </label>
            </div>

            <div className="mt-4">
                {error ? (
                    <div className="rounded-2xl border border-gray-200 py-16 text-center">
                        <p className="text-gray-700">Không tải được sản phẩm: {error}</p>
                        <Button className="mt-4" onClick={() => setReloadKey((k) => k + 1)}>Thử lại</Button>
                    </div>
                ) : loading ? (
                    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                        {Array.from({ length: PAGE_SIZE }, (_, i) => <ProductCardSkeleton key={i} />)}
                    </div>
                ) : data.items.length === 0 ? (
                    <div className="flex flex-col items-center rounded-2xl border border-gray-200 px-6 py-20 text-center">
            <span className="flex h-24 w-24 items-center justify-center rounded-full bg-green-50 text-green-600">
              <PackageSearch size={40} strokeWidth={1.25} />
            </span>
                        <h2 className="mt-6 text-xl font-semibold text-gray-900">Chưa có sản phẩm</h2>
                        <p className="mt-2 max-w-sm text-sm text-gray-600">Thương hiệu này chưa có sản phẩm trong mục đã chọn.</p>
                        {categoryId && (
                            <Button className="mt-6" size="l" onClick={() => update({ category: '' })}>Xem tất cả sản phẩm</Button>
                        )}
                    </div>
                ) : (
                    <>
                        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                            {data.items.map((p) => <ProductCard key={p.id} product={p} onAdd={addItem} />)}
                        </div>
                        <Pagination
                            page={page}
                            totalPages={data.totalPages}
                            total={data.total}
                            size={PAGE_SIZE}
                            onChange={(n) => { update({ page: n }); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                        />
                    </>
                )}
            </div>
        </div>
    );
}