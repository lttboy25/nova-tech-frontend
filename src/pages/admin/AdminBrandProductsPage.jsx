import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
    ArrowLeft, ChevronDown, ChevronLeft, ChevronRight, Eye, Package, Pencil, Plus, Search, Trash2,
} from 'lucide-react';
import { getBrandById } from '../../service/brandService.js';
import { getCategories, listProducts } from '../../service/productApi';
import { formatPrice } from '../../utils/product';

/* ------------------------------------------------------------------
   /admin/brands/:id/products  – sản phẩm của một thương hiệu (MANAGER)
   - Thông tin hãng:  getBrandById(id)  (GET /brands, cần đăng nhập)
   - Sản phẩm:        listProducts({ brandId, categoryId, keyword, page, size })
   Bộ lọc nằm trên URL (?q=&category=&page=&size=).
------------------------------------------------------------------- */
const PAGE_SIZES = [8, 16, 32];
const LOW_STOCK = 5;

const flatten = (cats) => cats.flatMap((c) => [c, ...flatten(c.children ?? [])]);
const stockOf = (p) => p.stock ?? p.stockQuantity ?? p.quantity ?? null;
const isOut = (p) => Boolean(p.outOfStock) || stockOf(p) === 0;
const categoryName = (p) =>
    typeof p.category === 'string' ? p.category : p.category?.name ?? p.categoryName ?? '—';

function pageWindow(current, total, span = 5) {
    const start = Math.max(1, Math.min(current - Math.floor(span / 2), total - span + 1));
    return Array.from({ length: Math.min(span, total) }, (_, i) => start + i);
}

function SaleStatus({ out }) {
    return (
        <span
            className={`inline-flex min-w-[116px] items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-sm ${
                out ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-700'
            }`}
        >
      <span className={`h-1.5 w-1.5 rounded-full ${out ? 'bg-red-500' : 'bg-green-500'}`} />
            {out ? 'Hết hàng' : 'Đang bán'}
    </span>
    );
}

function Thumb({ product }) {
    const [failed, setFailed] = useState(false);
    return (
        <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-xl bg-gray-50">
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

function IconLink({ to, label, children, ...props }) {
    return (
        <Link
            to={to}
            title={label}
            aria-label={label}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-900"
            {...props}
        >
            {children}
        </Link>
    );
}

export default function AdminBrandProductsPage() {
    const { id } = useParams();
    const [params, setParams] = useSearchParams();

    const q = params.get('q') ?? '';
    const categoryId = params.get('category') ?? '';
    const size = PAGE_SIZES.includes(Number(params.get('size'))) ? Number(params.get('size')) : PAGE_SIZES[0];
    const page = Math.max(1, Number(params.get('page')) || 1);

    const [brand, setBrand] = useState(undefined); // undefined: đang tải, null: không tìm thấy
    const [brandTotal, setBrandTotal] = useState(null);
    const [categories, setCategories] = useState([]);
    const [data, setData] = useState({ items: [], total: 0, totalPages: 0 });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [reloadKey, setReloadKey] = useState(0);
    const [keyword, setKeyword] = useState(q);
    const [notice, setNotice] = useState('');

    const update = (patch, { keepPage = false } = {}) => {
        const next = new URLSearchParams(params);
        Object.entries(patch).forEach(([k, v]) => {
            if (v === '' || v == null || (k === 'page' && v === 1) || (k === 'size' && v === PAGE_SIZES[0])) next.delete(k);
            else next.set(k, String(v));
        });
        if (!keepPage && !('page' in patch)) next.delete('page');
        setParams(next, { replace: true });
    };

    // Thông tin hãng, danh mục, tổng số sản phẩm của hãng
    useEffect(() => {
        let cancelled = false;
        setBrand(undefined);
        getBrandById(id)
            .then((b) => !cancelled && setBrand(b))
            .catch(() => !cancelled && setBrand(null));
        listProducts({ brandId: id, size: 1 })
            .then((r) => !cancelled && setBrandTotal(r.total))
            .catch(() => {});
        getCategories().then((c) => !cancelled && setCategories(flatten(c))).catch(() => {});
        return () => { cancelled = true; };
    }, [id]);

    // Gõ tìm kiếm: chờ 300ms rồi mới đưa lên URL
    useEffect(() => {
        if (keyword === q) return undefined;
        const t = setTimeout(() => update({ q: keyword.trim() }), 300);
        return () => clearTimeout(t);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [keyword]);

    // Danh sách sản phẩm
    useEffect(() => {
        let cancelled = false;
        setLoading(true);
        setError('');
        listProducts({ brandId: id, categoryId, keyword: q, sort: 'newest', page, size })
            .then((r) => !cancelled && setData(r))
            .catch((e) => !cancelled && setError(e?.message || 'Không tải được sản phẩm'))
            .finally(() => !cancelled && setLoading(false));
        return () => { cancelled = true; };
    }, [id, q, categoryId, page, size, reloadKey]);

    const hasFilter = Boolean(q || categoryId);
    const clearFilters = () => {
        setKeyword('');
        update({ q: '', category: '' });
    };

    const total = data.total ?? 0;
    const totalPages = Math.max(1, data.totalPages || Math.ceil(total / size));
    const from = total === 0 ? 0 : (page - 1) * size + 1;
    const to = Math.min(page * size, total);
    const brandName = brand?.name ?? '';
    const th = 'px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-gray-500';

    const stockClass = (p) => {
        const st = stockOf(p);
        if (isOut(p)) return 'font-medium text-red-600';
        if (st != null && st <= LOW_STOCK) return 'font-medium text-amber-500';
        return 'text-gray-900';
    };

    const headerBlock = useMemo(() => {
        if (brand === undefined) {
            return <div className="h-20 animate-pulse rounded-xl bg-gray-100" />;
        }
        if (brand === null) {
            return <p className="py-4 text-gray-700">Không tìm thấy thương hiệu này.</p>;
        }
        const active = brand.status === 'ACTIVE';
        return (
            <>
                <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-gray-200 bg-gray-50 p-2">
                    {brand.logo ? (
                        <img src={brand.logo} alt={brand.name} className="h-full w-full object-contain" />
                    ) : (
                        <span className="break-all text-center text-base font-extrabold uppercase tracking-wider text-gray-600">
              {brand.name.slice(0, 4)}
            </span>
                    )}
                </div>
                <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-3">
                        <h1 className="text-3xl font-bold text-gray-900">{brand.name}</h1>
                        <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-sm font-medium ${
                                active ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-600'
                            }`}
                        >
              <span className={`h-1.5 w-1.5 rounded-full ${active ? 'bg-green-500' : 'bg-gray-400'}`} />
                            {brand.status}
            </span>
                    </div>
                    <p className="mt-1 truncate text-gray-600">
                        {[brand.description, brandTotal != null ? `${brandTotal} sản phẩm` : ''].filter(Boolean).join(' · ')}
                    </p>
                </div>
            </>
        );
    }, [brand, brandTotal]);

    return (
        <div className="space-y-6">
            {/* Thông tin thương hiệu */}
            <section className="flex flex-wrap items-center gap-5 rounded-2xl border border-gray-200 bg-white p-6">
                {headerBlock}
                <Link
                    to="/admin/brands"
                    className="inline-flex h-11 items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 text-sm font-medium text-gray-900 hover:bg-gray-50"
                >
                    <ArrowLeft size={18} strokeWidth={1.5} /> Quay lại thương hiệu
                </Link>
            </section>

            {notice && (
                <div role="status" className="rounded-lg bg-amber-50 px-4 py-2.5 text-sm text-amber-800">{notice}</div>
            )}

            <section className="rounded-2xl border border-gray-200 bg-white">
                {/* Bộ lọc */}
                <div className="flex flex-wrap items-center gap-3 p-5">
                    <div className="relative min-w-[240px] flex-1 sm:max-w-[400px]">
                        <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                        <input
                            value={keyword}
                            onChange={(e) => setKeyword(e.target.value)}
                            placeholder={`Tìm sản phẩm ${brandName}`.trim()}
                            className="h-11 w-full rounded-lg border border-gray-300 pl-10 pr-3 text-sm placeholder:text-gray-400 focus:border-green-600 focus:outline-none focus:ring-2 focus:ring-green-500/25"
                        />
                    </div>
                    <label className="relative flex h-11 items-center rounded-lg border border-gray-300 pl-4 pr-9 text-sm">
                        Danh mục:&nbsp;
                        <select
                            value={categoryId}
                            onChange={(e) => update({ category: e.target.value })}
                            className="max-w-[180px] cursor-pointer appearance-none truncate bg-transparent pr-1 font-medium text-gray-900 focus:outline-none"
                        >
                            <option value="">Tất cả</option>
                            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                        </select>
                        <ChevronDown size={16} className="pointer-events-none absolute right-3 text-gray-500" />
                    </label>
                    <button
                        type="button"
                        onClick={clearFilters}
                        className="px-2 text-sm font-medium text-green-700 hover:text-green-800 hover:underline"
                    >
                        Xóa bộ lọc
                    </button>
                    <Link
                        to={`/admin/products/new?brand=${id}`}
                        className="ml-auto inline-flex h-11 items-center gap-2 rounded-lg bg-green-600 px-5 text-sm font-medium text-white hover:bg-green-700"
                    >
                        <Plus size={18} /> Thêm sản phẩm
                    </Link>
                </div>

                {/* Bảng */}
                {error ? (
                    <div className="border-t border-gray-200 py-16 text-center">
                        <p className="text-gray-700">Không tải được sản phẩm: {error}</p>
                        <button
                            type="button"
                            onClick={() => setReloadKey((k) => k + 1)}
                            className="mt-4 h-10 rounded-lg bg-green-600 px-5 text-sm font-medium text-white hover:bg-green-700"
                        >
                            Thử lại
                        </button>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[900px] text-sm">
                            <thead className="bg-gray-50">
                            <tr>
                                <th className={`${th} w-24 pl-5`} aria-label="Ảnh" />
                                <th className={th}>Sản phẩm</th>
                                <th className={th}>Danh mục</th>
                                <th className={th}>Giá bán</th>
                                <th className={th}>Tồn</th>
                                <th className={th}>Trạng thái</th>
                                <th className={`${th} pr-6 text-right`}>Thao tác</th>
                            </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200 border-t border-gray-200">
                            {loading ? (
                                Array.from({ length: size > 8 ? 8 : size }, (_, i) => (
                                    <tr key={i}>
                                        <td colSpan={7} className="px-5 py-3"><div className="h-12 animate-pulse rounded-lg bg-gray-100" /></td>
                                    </tr>
                                ))
                            ) : data.items.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="px-6 py-16 text-center text-gray-600">
                                        {hasFilter ? 'Không có sản phẩm phù hợp với bộ lọc.' : 'Thương hiệu này chưa có sản phẩm.'}
                                    </td>
                                </tr>
                            ) : (
                                data.items.map((p) => {
                                    const out = isOut(p);
                                    const st = stockOf(p);
                                    return (
                                        <tr key={p.id} className="hover:bg-gray-50/60">
                                            <td className="py-3 pl-5 pr-2"><Thumb product={p} /></td>
                                            <td className="px-4 py-3 text-base font-medium text-gray-900">{p.name}</td>
                                            <td className="px-4 py-3 text-gray-600">{categoryName(p)}</td>
                                            <td className="whitespace-nowrap px-4 py-3 text-base text-gray-900">{formatPrice(p.price)}</td>
                                            <td className={`px-4 py-3 text-base ${stockClass(p)}`}>{st ?? (out ? 0 : '—')}</td>
                                            <td className="px-4 py-3"><SaleStatus out={out} /></td>
                                            <td className="py-3 pl-4 pr-6">
                                                <div className="flex items-center justify-end gap-1">
                                                    <IconLink to={`/products/${p.id}`} label="Xem trên cửa hàng" target="_blank" rel="noreferrer">
                                                        <Eye size={18} strokeWidth={1.5} />
                                                    </IconLink>
                                                    <IconLink to={`/admin/products/${p.id}`} label="Sửa sản phẩm">
                                                        <Pencil size={18} strokeWidth={1.5} />
                                                    </IconLink>
                                                    <button
                                                        type="button"
                                                        title="Xóa sản phẩm"
                                                        aria-label={`Xóa ${p.name}`}
                                                        onClick={() => setNotice('Xóa sản phẩm sẽ dùng được khi trang Quản lý sản phẩm hoàn thiện.')}
                                                        className="flex h-9 w-9 items-center justify-center rounded-lg text-gray-500 hover:bg-red-50 hover:text-red-600"
                                                    >
                                                        <Trash2 size={18} strokeWidth={1.5} />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                            </tbody>
                        </table>
                    </div>
                )}

                {/* Chân bảng */}
                {!error && (
                    <div className="flex flex-wrap items-center justify-between gap-4 border-t border-gray-200 px-6 py-4 text-sm text-gray-600">
                        <span>Hiển thị {from}–{to} trong {total} sản phẩm</span>
                        <div className="flex items-center gap-3">
                            <span>Số dòng/trang</span>
                            <label className="relative flex h-10 items-center rounded-lg border border-gray-300 pl-3 pr-8">
                                <select
                                    value={size}
                                    onChange={(e) => update({ size: Number(e.target.value) })}
                                    className="cursor-pointer appearance-none bg-transparent font-medium text-gray-900 focus:outline-none"
                                >
                                    {PAGE_SIZES.map((n) => <option key={n} value={n}>{n}</option>)}
                                </select>
                                <ChevronDown size={14} className="pointer-events-none absolute right-2.5 text-gray-500" />
                            </label>
                            <div className="flex items-center gap-1.5">
                                <button
                                    type="button"
                                    aria-label="Trang trước"
                                    disabled={page === 1}
                                    onClick={() => update({ page: page - 1 })}
                                    className="flex h-10 w-10 items-center justify-center rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                                >
                                    <ChevronLeft size={16} />
                                </button>
                                {pageWindow(page, totalPages).map((n) => (
                                    <button
                                        key={n}
                                        type="button"
                                        aria-current={n === page ? 'page' : undefined}
                                        onClick={() => update({ page: n })}
                                        className={`flex h-10 w-10 items-center justify-center rounded-lg border text-sm ${
                                            n === page
                                                ? 'border-green-600 bg-green-600 font-semibold text-white'
                                                : 'border-gray-300 text-gray-800 hover:bg-gray-50'
                                        }`}
                                    >
                                        {n}
                                    </button>
                                ))}
                                <button
                                    type="button"
                                    aria-label="Trang sau"
                                    disabled={page >= totalPages}
                                    onClick={() => update({ page: page + 1 })}
                                    className="flex h-10 w-10 items-center justify-center rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                                >
                                    <ChevronRight size={16} />
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </section>
        </div>
    );
}