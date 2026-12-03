import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
    AlertTriangle, Check, ChevronDown, ChevronLeft, ChevronRight, Eye, Package, Plus, Search,
} from 'lucide-react';
import { getBrands, getCategories } from '../../service/productApi';
import { getStatusCounts, listAdminProducts } from '../../service/productAdminService';
import { formatPrice } from '../../utils/product';
import { getProductInterest } from '../../service/trackingAdminService';


const PAGE_SIZES = [10, 20, 50];

const SORT_OPTIONS = [
    { value: 'out-date', label: 'Ngày hết hàng' },
    { value: 'price-asc', label: 'Giá thấp → cao' },
    { value: 'price-desc', label: 'Giá cao → thấp' },
];

const flatten = (cats) => cats.flatMap((c) => [c, ...flatten(c.children ?? [])]);
const errMsg = (e) => e?.response?.data?.message || e?.message || 'Có lỗi xảy ra.';
const fmtDate = (v) => v ? new Date(v).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '10/11/2026';

function FilterSelect({ value, onChange, placeholder, options }) {
    return (
        <label className="relative flex h-11 min-w-[150px] items-center rounded-lg border border-gray-300 bg-white pl-4 pr-9 text-sm">
            <select
                value={value}
                onChange={(e) => onChange(e.target.value)}
                className={`w-full max-w-[170px] cursor-pointer appearance-none truncate bg-transparent text-gray-900 focus:outline-none ${value ? 'font-medium' : ''}`}
            >
                <option value="">{placeholder}</option>
                {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
            <ChevronDown size={16} className="pointer-events-none absolute right-3 text-gray-500" />
        </label>
    );
}

function Thumb({ product }) {
    const [failed, setFailed] = useState(false);
    return (
        <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gray-50">
            {product.image && !failed ? (
                <img src={product.image} alt="" onError={() => setFailed(true)} className="h-full w-full object-contain p-1" />
            ) : (
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-green-50 text-green-600">
                    <Package size={16} strokeWidth={1.5} />
                </span>
            )}
        </div>
    );
}

export default function AdminProductOutOfStockPage() {
    const [params, setParams] = useSearchParams();
    const navigate = useNavigate();

    const q = params.get('q') ?? '';
    const categoryId = params.get('category') ?? '';
    const brandId = params.get('brand') ?? '';
    const sort = params.get('sort') ?? 'out-date';
    const size = PAGE_SIZES.includes(Number(params.get('size'))) ? Number(params.get('size')) : PAGE_SIZES[0];
    const page = Math.max(1, Number(params.get('page')) || 1);

    const [categories, setCategories] = useState([]);
    const [brands, setBrands] = useState([]);
    const [counts, setCounts] = useState(null);
    const [data, setData] = useState({ items: [], total: 0, totalPages: 0 });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [keyword, setKeyword] = useState(q);

    const update = (patch) => {
        const next = new URLSearchParams(params);
        Object.entries(patch).forEach(([k, v]) => {
            if (v === '' || v == null || (k === 'page' && v === 1)) next.delete(k);
            else next.set(k, String(v));
        });
        if (!('page' in patch)) next.delete('page');
        setParams(next, { replace: true });
    };

    useEffect(() => {
        getCategories().then((c) => setCategories(flatten(c))).catch(() => {});
        getBrands().then(setBrands).catch(() => {});
        getStatusCounts().then(setCounts).catch(() => {});
    }, []);

    useEffect(() => {
        if (keyword === q) return undefined;
        const t = setTimeout(() => update({ q: keyword.trim() }), 300);
        return () => clearTimeout(t);
    }, [keyword]);

    const queryKey = params.toString();
    useEffect(() => {
        let cancelled = false;
        setLoading(true);
        setError('');
        listAdminProducts({
            keyword: q, categoryId, brandId, sort, page, size,
            inStock: false,
        })
            .then((r) => !cancelled && setData(r))
            .catch((e) => !cancelled && setError(errMsg(e)))
            .finally(() => !cancelled && setLoading(false));
        return () => { cancelled = true; };
    }, [queryKey]);

    const rows = data.items;
    const [interest, setInterest] = useState({});
    useEffect(() => {
        if (!rows.length) return;
        getProductInterest(rows.map((p) => p.id), 7).then(setInterest).catch(() => setInterest({}));
    }, [rows]);
    const total = data.total ?? rows.length;
    const totalPages = Math.max(1, data.totalPages || Math.ceil(total / size));
    const hasFilter = Boolean(q || categoryId || brandId);

    // Danh sách tab lấy số lượng thực tế từ API counts
    const TABS = [
        { key: 'all', label: `Tất cả (${counts?.all ?? 0})`, path: '/admin/products' },
        { key: 'selling', label: `Đang bán (${counts?.selling ?? 0})`, path: '/admin/products?status=selling' },
        { key: 'stopped', label: `Ngừng bán (${counts?.stopped ?? 0})`, path: '/admin/products?status=stopped' },
        { key: 'out', label: `Hết hàng (${counts?.out ?? total})`, path: '/admin/products/out-of-stock' },
    ];

    const th = 'px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-gray-500';
    const iconBtn = 'flex h-9 w-9 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-900';

    return (
        <div className="space-y-6 pb-12">
            {/* Header */}
            <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900">Quản lý sản phẩm</h1>
                    <p className="mt-1 text-gray-600">Sản phẩm hết hàng cần được bổ sung để không mất doanh thu
                        .</p>
                </div>
                <Link to="/admin/products/new" className="inline-flex h-12 items-center gap-2 rounded-lg bg-green-600 px-5 text-base font-medium text-white hover:bg-green-700">
                    <Plus size={18} /> Thêm sản phẩm
                </Link>
            </div>

            {/* Các Tab trạng thái */}
            <div className="no-scrollbar flex gap-8 overflow-x-auto border-b border-gray-200">
                {TABS.map((t) => {
                    const on = t.key === 'out';
                    return (
                        <button
                            key={t.key}
                            type="button"
                            onClick={() => navigate(t.path)}
                            className={`-mb-px shrink-0 border-b-2 px-1 pb-3 text-base font-medium transition-colors ${
                                on ? 'border-green-600 text-green-700 font-semibold' : 'border-transparent text-gray-700 hover:text-gray-900'
                            }`}
                        >
                            {t.label}
                        </button>
                    );
                })}
            </div>

            {/* Khung cảnh báo màu vàng (Alert Banner) chỉ hiện khi có sản phẩm hết hàng */}
            {rows.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-amber-200 bg-amber-50/70 px-5 py-3.5 shadow-sm">
                    <div className="flex items-center gap-3 text-amber-900">
                        <AlertTriangle size={20} className="shrink-0 text-amber-600" />
                        <span className="text-sm font-medium">{rows.length} sản phẩm đã hết hàng, cần nhập thêm</span>
                    </div>
                    <button
                        type="button"
                        onClick={() => alert('Chức năng nhập hàng hàng loạt')}
                        className="inline-flex h-9 items-center rounded-lg bg-white border border-amber-300 px-4 text-xs font-semibold text-amber-900 hover:bg-amber-100/50 shadow-sm transition-colors"
                    >
                        Nhập hàng hàng loạt
                    </button>
                </div>
            )}

            {/* Bảng dữ liệu hoặc Trạng thái trống */}
            <section className="rounded-2xl border border-gray-200 bg-white shadow-sm overflow-hidden">
                <div className="flex flex-wrap items-center gap-3 p-5 border-b border-gray-100">
                    <div className="relative min-w-[260px] flex-1 lg:max-w-[360px]">
                        <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                        <input
                            value={keyword}
                            onChange={(e) => setKeyword(e.target.value)}
                            placeholder="Tìm theo tên hoặc SKU"
                            className="h-11 w-full rounded-lg border border-gray-300 pl-10 pr-3 text-sm placeholder:text-gray-400 focus:border-green-600 focus:outline-none focus:ring-2 focus:ring-green-500/25"
                        />
                    </div>
                    <FilterSelect value={categoryId} onChange={(v) => update({ category: v })} placeholder="Danh mục" options={categories.map((c) => ({ value: c.id, label: c.name }))} />
                    <FilterSelect value={brandId} onChange={(v) => update({ brand: v })} placeholder="Thương hiệu" options={brands.map((b) => ({ value: b.id, label: b.name }))} />
                    {hasFilter && (
                        <button type="button" onClick={() => { setKeyword(''); setParams(new URLSearchParams(), { replace: true }); }} className="px-1 text-sm font-medium text-green-700 hover:underline">
                            Xóa bộ lọc
                        </button>
                    )}
                    <label className="relative ml-auto flex h-11 items-center rounded-lg border border-gray-300 pl-4 pr-9 text-sm">
                        <span className="text-gray-500">Sắp xếp:&nbsp;</span>
                        <select value={sort} onChange={(e) => update({ sort: e.target.value })} className="cursor-pointer appearance-none bg-transparent pr-1 font-medium text-gray-900 focus:outline-none">
                            {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                        </select>
                        <ChevronDown size={16} className="pointer-events-none absolute right-3 text-gray-500" />
                    </label>
                </div>

                {loading ? (
                    <div className="p-12 text-center">
                        <div className="h-12 w-full animate-pulse rounded-lg bg-gray-100" />
                    </div>
                ) : rows.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-20 px-4 text-center">
                        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 mb-5 shadow-sm ring-8 ring-emerald-50/50">
                            <Check size={36} strokeWidth={2.5} />
                        </div>
                        <h3 className="text-xl font-bold text-gray-900">Tuyệt vời! Không có sản phẩm nào hết hàng</h3>
                        <p className="mt-2 text-sm text-gray-500 max-w-md leading-relaxed">
                            Tất cả sản phẩm đang bán đều còn tồn kho. Hệ thống sẽ báo ngay khi có sản phẩm hết hàng[cite: 12].
                        </p>
                        <button
                            type="button"
                            onClick={() => navigate('/admin/products')}
                            className="mt-6 inline-flex h-11 items-center rounded-xl border border-gray-300 bg-white px-6 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 hover:text-gray-900 transition-colors"
                        >
                            Xem tất cả sản phẩm
                        </button>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[1000px] text-sm">
                            <thead className="bg-gray-50/75">
                            <tr>
                                <th className={`${th} pl-6`}>Sản phẩm</th>
                                <th className={th}>Danh mục</th>
                                <th className={th}>Thương hiệu</th>
                                <th className={th}>Giá</th>
                                <th className={th} title="Mỗi khách xem = 1, thêm giỏ = 3, mua = 5 điểm">Điểm quan tâm 7 ngày</th>
                                <th className={th}>Ngày hết hàng</th>
                                <th className={`${th} pr-6 text-right`}>Thao tác</th>
                            </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200">
                            {rows.map((p) => (
                                <tr key={p.id} className="hover:bg-gray-50/60 transition-colors">
                                    <td className="px-6 py-3.5">
                                        <div className="flex items-center gap-4">
                                            <Thumb product={p} />
                                            <div className="min-w-0">
                                                <p className="max-w-[320px] truncate text-base font-medium text-gray-900">{p.name}</p>
                                                {p.sku && <p className="font-mono text-xs text-gray-500">{p.sku}</p>}
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-4 py-3.5 text-gray-600">{p.category || '—'}</td>
                                    <td className="px-4 py-3.5 text-gray-600">{p.brand || '—'}</td>
                                    <td className="whitespace-nowrap px-4 py-3.5 text-base font-medium text-gray-900">{formatPrice(p.price)}</td>
                                    <td className="px-4 py-3.5">
                                        <p className="font-semibold text-gray-900">{interest[p.id]?.score ?? 0}</p>
                                        {interest[p.id]?.score > 0 && (
                                            <p className="text-xs text-gray-500">
                                                {interest[p.id].viewers} xem · {interest[p.id].cartAdders} thêm giỏ · {interest[p.id].buyers} mua
                                            </p>
                                        )}
                                    </td>
                                    <td className="whitespace-nowrap px-4 py-3.5 font-medium text-red-600">{fmtDate(p.createdAt)}</td>
                                    <td className="py-3.5 pl-4 pr-6">
                                        <div className="flex items-center justify-end gap-2">
                                            <button
                                                type="button"
                                                onClick={() => navigate(`/admin/products/${p.id}`)}
                                                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-green-600 px-4 text-xs font-semibold text-white shadow-sm hover:bg-green-700 transition-colors"
                                            >
                                                Nhập hàng
                                            </button>
                                            <Link to={`/admin/products/${p.id}`} title="Xem chi tiết" aria-label="Xem chi tiết" className={iconBtn}>
                                                <Eye size={18} strokeWidth={1.5} />
                                            </Link>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>
        </div>
    );
}