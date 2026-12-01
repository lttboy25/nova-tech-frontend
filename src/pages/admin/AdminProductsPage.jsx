import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
    ArrowRight, ChevronDown, ChevronLeft, ChevronRight, Eye, Image as ImageIcon, Loader2, Package, Pencil, Plus, Search, Trash2, X,
} from 'lucide-react';
import { getBrands, getCategories } from '../../service/productApi';
import {
    adjustProductStock, deleteProduct, getStatusCounts, listAdminProducts, setProductStatus,
} from '../../service/productAdminService';
import { formatPrice } from '../../utils/product';
import AiReindexButton from '../../components/admin/AiReindexButton';

const PAGE_SIZES = [10, 20, 50];
const LOW_STOCK = 5;

const TABS = [
    { key: '', label: 'Tất cả', count: 'all' },
    { key: 'selling', label: 'Đang bán', count: 'selling' },
    { key: 'stopped', label: 'Ngừng bán', count: 'stopped' },
    { key: 'out', label: 'Hết hàng', count: 'out' },
];
const STATUS_OPTIONS = TABS.filter((t) => t.key).map((t) => ({ value: t.key, label: t.label }));
const PRICE_OPTIONS = [
    { value: '0-5000000', label: 'Dưới 5 triệu' },
    { value: '5000000-15000000', label: '5 – 15 triệu' },
    { value: '15000000-30000000', label: '15 – 30 triệu' },
    { value: '30000000-', label: 'Trên 30 triệu' },
];
const SORT_OPTIONS = [
    { value: 'newest', label: 'Ngày tạo' },
    { value: 'price-asc', label: 'Giá thấp → cao' },
    { value: 'price-desc', label: 'Giá cao → thấp' },
];

const flatten = (cats) => cats.flatMap((c) => [c, ...flatten(c.children ?? [])]);
const errMsg = (e) => {
    const d = e?.response?.data;
    const msg = d?.message || e?.message || 'Có lỗi xảy ra, vui lòng thử lại.';
    let detail = '';
    if (Array.isArray(d?.errors)) {
        detail = d.errors.map((x) => (typeof x === 'string' ? x : x?.message ?? x?.defaultMessage ?? JSON.stringify(x))).join('; ');
    } else if (d?.errors && typeof d.errors === 'object') {
        detail = Object.entries(d.errors).map(([k, v]) => `${k}: ${v}`).join('; ');
    }
    return detail ? `${msg} (${detail})` : msg;
};
const fmtDate = (v) =>
    v ? new Date(v).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '—';
const isOut = (p) => p.stock != null && Number(p.stock) === 0;

function pageItems(cur, total) {
    if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
    const nums = [...new Set([1, 2, 3, total, cur - 1, cur, cur + 1].filter((n) => n >= 1 && n <= total))].sort((a, b) => a - b);
    const out = [];
    nums.forEach((n, i) => {
        if (i && n - nums[i - 1] > 1) out.push('…');
        out.push(n);
    });
    return out;
}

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

function Switch({ checked, disabled, onChange, label }) {
    return (
        <button
            type="button"
            role="switch"
            aria-checked={checked}
            aria-label={label}
            disabled={disabled}
            onClick={onChange}
            className={`relative h-7 w-12 shrink-0 rounded-full transition-colors disabled:opacity-60 ${checked ? 'bg-green-500' : 'bg-gray-300'}`}
        >
            <span className={`absolute left-0.5 top-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-5' : ''}`} />
        </button>
    );
}

function Thumb({ product, bg = 'bg-gray-50' }) {
    const [failed, setFailed] = useState(false);
    return (
        <div className={`flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl ${bg}`}>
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

function StockCell({ product, onEdit }) {
    const stock = product.stock;
    const tone = isOut(product)
        ? 'font-medium text-red-600'
        : stock != null && stock <= LOW_STOCK
            ? 'font-medium text-amber-500'
            : 'text-gray-900';
    return (
        <div className="flex items-center gap-2">
            <span className={`text-base ${tone}`}>{stock == null ? '—' : isOut(product) ? 'Hết hàng' : stock}</span>
            <button
                type="button"
                aria-label={`Cập nhật tồn kho ${product.name}`}
                title="Cập nhật tồn kho"
                onClick={onEdit}
                className="text-gray-400 hover:text-gray-700"
            >
                <Pencil size={15} strokeWidth={1.5} />
            </button>
        </div>
    );
}

const STOCK_MODES = [
    {
        key: 'add',
        label: 'Nhập thêm',
        qty: 'Số lượng nhập thêm',
        reasons: ['Nhập hàng từ nhà cung cấp', 'Khách trả hàng', 'Kiểm kê (thừa hàng)', 'Khác'],
    },
    {
        key: 'remove',
        label: 'Xuất bớt',
        qty: 'Số lượng xuất bớt',
        reasons: ['Hàng lỗi / hư hỏng', 'Thất lạc', 'Kiểm kê (thiếu hàng)', 'Xuất bán ngoài hệ thống', 'Khác'],
    },
    {
        key: 'set',
        label: 'Đặt lại',
        qty: 'Số lượng tồn mới',
        reasons: ['Kiểm kê kho', 'Điều chỉnh sai sót', 'Khác'],
    },
];

function StockModal({ product, onSave, onClose }) {
    const current = Number(product.stock ?? 0);
    const [mode, setMode] = useState('add');
    const [qty, setQty] = useState('');
    const [reason, setReason] = useState(STOCK_MODES[0].reasons[0]);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const cfg = STOCK_MODES.find((m) => m.key === mode);

    const n = qty === '' ? null : Number(qty);
    const validNum = n != null && Number.isInteger(n) && n >= 0;
    const next = !validNum ? null : mode === 'add' ? current + n : mode === 'remove' ? current - n : n;
    const negative = next != null && next < 0;

    useEffect(() => {
        const onKey = (e) => e.key === 'Escape' && !busy && onClose();
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [busy, onClose]);

    const changeMode = (m) => {
        setMode(m.key);
        setReason(m.reasons[0]);
        setError('');
    };

    const submit = async (e) => {
        e.preventDefault();
        if (!validNum) return setError('Vui lòng nhập số lượng hợp lệ (số nguyên, không âm).');
        if (mode !== 'set' && n === 0) return setError('Số lượng phải lớn hơn 0.');
        if (negative) return setError(`Không thể xuất quá tồn kho hiện tại (${current}).`);
        if (next === current) return setError('Tồn kho sau cập nhật không thay đổi.');
        setBusy(true);
        setError('');
        try {
            await onSave(next, `${cfg.label}: ${reason}`);
        } catch (err) {
            setError(errMsg(err));
            setBusy(false);
        }
    };

    const currentTone = current === 0 ? 'text-red-600' : current <= LOW_STOCK ? 'text-amber-500' : 'text-gray-900';
    const afterBox = next == null
        ? 'border-gray-200 bg-gray-50 text-gray-400'
        : negative
            ? 'border-red-200 bg-red-50 text-red-600'
            : 'border-green-200 bg-green-50 text-green-700';

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/40 p-4"
            onMouseDown={(e) => e.target === e.currentTarget && !busy && onClose()}
        >
            <form
                onSubmit={submit}
                noValidate
                role="dialog"
                aria-modal="true"
                aria-labelledby="stock-title"
                className="max-h-[calc(100vh-2rem)] w-full max-w-[540px] overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
            >
                <div className="flex items-start gap-4">
                    <Thumb product={product} />
                    <div className="min-w-0 flex-1">
                        <h2 id="stock-title" className="text-2xl font-semibold text-gray-900">Cập nhật tồn kho</h2>
                        <p className="mt-0.5 truncate text-base text-gray-600">
                            {product.name}
                            {product.sku && <> · <span className="font-mono text-sm text-gray-700">{product.sku}</span></>}
                        </p>
                    </div>
                    <button type="button" aria-label="Đóng" onClick={onClose} disabled={busy} className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 disabled:opacity-50">
                        <X size={20} />
                    </button>
                </div>

                <div className="mt-5 flex items-center justify-between rounded-xl bg-gray-50 px-5 py-4">
                    <span className="text-base text-gray-700">Tồn kho hiện tại</span>
                    <span className={`text-xl font-semibold ${currentTone}`}>{product.stock == null ? '—' : current}</span>
                </div>

                <div className="mt-5">
                    <span className="mb-1.5 block text-sm font-medium text-gray-900">Hình thức</span>
                    <div role="radiogroup" aria-label="Hình thức" className="grid grid-cols-3 rounded-xl bg-gray-100 p-1">
                        {STOCK_MODES.map((m) => (
                            <button
                                key={m.key}
                                type="button"
                                role="radio"
                                aria-checked={mode === m.key}
                                onClick={() => changeMode(m)}
                                className={`h-10 rounded-lg text-sm font-medium transition-colors ${
                                    mode === m.key ? 'bg-white text-green-700 shadow-sm' : 'text-gray-700 hover:text-gray-900'
                                }`}
                            >
                                {m.label}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                    <label className="block">
                        <span className="mb-1.5 block text-sm font-medium text-gray-900">
                          {cfg.qty} <span className="text-red-600">*</span>
                        </span>
                        <input
                            type="number"
                            inputMode="numeric"
                            min={0}
                            value={qty}
                            autoFocus
                            onChange={(e) => { setQty(e.target.value); setError(''); }}
                            placeholder="0"
                            className="h-12 w-full rounded-lg border border-gray-300 px-3.5 text-base placeholder:text-gray-400 focus:border-green-600 focus:outline-none focus:ring-2 focus:ring-green-500/25"
                        />
                    </label>
                    <div>
                        <span className="mb-1.5 block text-sm font-medium text-gray-900">Tồn sau cập nhật</span>
                        <div className={`flex h-12 items-center gap-2.5 rounded-lg border px-3.5 text-base ${afterBox}`} aria-live="polite">
                            {next == null ? (
                                '—'
                            ) : (
                                <>
                                    <span className="text-gray-500">{current}</span>
                                    <ArrowRight size={16} strokeWidth={1.75} />
                                    <span className="text-xl font-semibold">{next}</span>
                                </>
                            )}
                        </div>
                    </div>
                </div>

                <label className="mt-5 block">
                    <span className="mb-1.5 block text-sm font-medium text-gray-900">Lý do <span className="text-red-600">*</span></span>
                    <span className="relative flex h-12 items-center rounded-lg border border-gray-300 pl-3.5 pr-10">
                        <select value={reason} onChange={(e) => setReason(e.target.value)} className="w-full cursor-pointer appearance-none bg-transparent text-base text-gray-900 focus:outline-none">
                          {cfg.reasons.map((r) => <option key={r} value={r}>{r}</option>)}
                        </select>
                        <ChevronDown size={18} className="pointer-events-none absolute right-3.5 text-gray-500" />
                    </span>
                </label>

                {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

                <div className="mt-6 flex justify-end gap-3">
                    <button type="button" onClick={onClose} disabled={busy} className="h-11 rounded-lg border border-gray-300 bg-white px-5 text-sm font-medium text-gray-900 hover:bg-gray-50 disabled:opacity-60">
                        Hủy
                    </button>
                    <button type="submit" disabled={busy} className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-green-600 px-5 text-sm font-medium text-white hover:bg-green-700 active:bg-green-800 disabled:opacity-60">
                        {busy && <Loader2 size={16} className="animate-spin" />} Cập nhật tồn kho
                    </button>
                </div>
            </form>
        </div>
    );
}

function DeleteProductModal({ product, count, onConfirm, onClose }) {
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const single = Boolean(product);

    const run = async () => {
        setBusy(true);
        setError('');
        try { await onConfirm(); } catch (e) { setError(errMsg(e)); setBusy(false); }
    };
    useEffect(() => {
        const onKey = (e) => e.key === 'Escape' && !busy && onClose();
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [busy, onClose]);

    const meta = single
        ? [product.sku, product.stock != null ? `Tồn ${product.stock}` : ''].filter(Boolean).join(' · ')
        : '';

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/40 p-4"
            onMouseDown={(e) => e.target === e.currentTarget && !busy && onClose()}
        >
            <div
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="delete-product-title"
                aria-describedby="delete-product-desc"
                className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl"
            >
                <div className="flex gap-4">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600">
                        <Trash2 size={22} strokeWidth={1.5} />
                    </span>
                    <div className="min-w-0">
                        <h2 id="delete-product-title" className="text-xl font-semibold text-gray-900">
                            {single ? `Xóa sản phẩm ${product.name}?` : `Xóa ${count} sản phẩm đã chọn?`}
                        </h2>
                        <p id="delete-product-desc" className="mt-2 text-base leading-6 text-gray-600">
                            {single ? 'Sản phẩm' : 'Các sản phẩm'} sẽ bị xóa khỏi cửa hàng và không thể khôi phục. Các đơn hàng cũ vẫn giữ thông tin sản phẩm để đối soát.
                        </p>
                    </div>
                </div>

                {single && (
                    <div className="mt-5 flex items-center gap-4 rounded-xl bg-gray-50 p-4">
                        <Thumb product={product} bg="bg-white" />
                        <div className="min-w-0">
                            <p className="truncate text-base font-medium text-gray-900" title={product.name}>{product.name}</p>
                            {meta && <p className="font-mono text-sm text-gray-500">{meta}</p>}
                        </div>
                    </div>
                )}

                {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

                <div className="mt-6 flex justify-end gap-3">
                    <button
                        type="button"
                        autoFocus
                        onClick={onClose}
                        disabled={busy}
                        className="h-11 rounded-lg border border-gray-300 bg-white px-5 text-sm font-medium text-gray-900 hover:bg-gray-50 disabled:opacity-60"
                    >
                        Hủy
                    </button>
                    <button
                        type="button"
                        onClick={run}
                        disabled={busy}
                        className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-red-600 px-5 text-sm font-medium text-white hover:bg-red-700 active:bg-red-800 disabled:opacity-60"
                    >
                        {busy ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} strokeWidth={1.75} />}
                        {single ? 'Xóa sản phẩm' : `Xóa ${count} sản phẩm`}
                    </button>
                </div>
            </div>
        </div>
    );
}

/* ---------- Trang chính ---------- */
export default function AdminProductsPage() {
    const [params, setParams] = useSearchParams();
    const navigate = useNavigate(); // <--- Đã khai báo navigate đầy đủ ở đây
    const q = params.get('q') ?? '';
    const categoryId = params.get('category') ?? '';
    const brandId = params.get('brand') ?? '';
    const price = params.get('price') ?? '';
    const status = params.get('status') ?? '';
    const sort = params.get('sort') ?? 'newest';
    const size = PAGE_SIZES.includes(Number(params.get('size'))) ? Number(params.get('size')) : PAGE_SIZES[0];
    const page = Math.max(1, Number(params.get('page')) || 1);

    const [categories, setCategories] = useState([]);
    const [brands, setBrands] = useState([]);
    const [counts, setCounts] = useState(null);
    const [data, setData] = useState({ items: [], total: 0, totalPages: 0 });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [reloadKey, setReloadKey] = useState(0);
    const [keyword, setKeyword] = useState(q);
    const [selected, setSelected] = useState(() => new Set());
    const [busyId, setBusyId] = useState(null);
    const [notice, setNotice] = useState(null);
    const [stockEdit, setStockEdit] = useState(null);
    const [confirm, setConfirm] = useState(null);
    const headCheck = useRef(null);

    const update = (patch) => {
        const next = new URLSearchParams(params);
        Object.entries(patch).forEach(([k, v]) => {
            if (v === '' || v == null || (k === 'page' && v === 1) || (k === 'sort' && v === 'newest') || (k === 'size' && v === PAGE_SIZES[0])) next.delete(k);
            else next.set(k, String(v));
        });
        if (!('page' in patch)) next.delete('page');
        setParams(next, { replace: true });
    };
    const reload = () => setReloadKey((k) => k + 1);

    useEffect(() => {
        getCategories().then((c) => setCategories(flatten(c))).catch(() => {});
        getBrands().then(setBrands).catch(() => {});
    }, []);

    useEffect(() => {
        getStatusCounts().then(setCounts).catch(() => {});
    }, [reloadKey]);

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
        const [minPrice = '', maxPrice = ''] = price ? price.split('-') : [];
        listAdminProducts({
            keyword: q, categoryId, brandId, minPrice, maxPrice, sort, page, size,
            status: status === 'selling' ? 'ACTIVE' : status === 'stopped' ? 'INACTIVE' : '',
            inStock: status === 'out' ? false : undefined,
        })
            .then((r) => !cancelled && setData(r))
            .catch((e) => !cancelled && setError(errMsg(e)))
            .finally(() => !cancelled && setLoading(false));
        return () => { cancelled = true; };
    }, [queryKey, reloadKey]);

    useEffect(() => { setSelected(new Set()); }, [queryKey]);
    useEffect(() => {
        if (!notice) return undefined;
        const t = setTimeout(() => setNotice(null), 4000);
        return () => clearTimeout(t);
    }, [notice]);

    const rows = data.items;
    const allChecked = rows.length > 0 && rows.every((p) => selected.has(p.id));
    const someChecked = rows.some((p) => selected.has(p.id));
    useEffect(() => {
        if (headCheck.current) headCheck.current.indeterminate = someChecked && !allChecked;
    }, [someChecked, allChecked]);

    const toggleAll = () => setSelected(allChecked ? new Set() : new Set(rows.map((p) => p.id)));
    const toggleOne = (id) =>
        setSelected((s) => {
            const n = new Set(s);
            if (n.has(id)) n.delete(id); else n.add(id);
            return n;
        });

    const total = data.total ?? 0;
    const totalPages = Math.max(1, data.totalPages || Math.ceil(total / size));
    const from = total === 0 ? 0 : (page - 1) * size + 1;
    const to = Math.min(page * size, total);
    const hasFilter = Boolean(q || categoryId || brandId || price || status);

    const toggleStatus = async (p) => {
        const next = p.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
        setBusyId(p.id);
        try {
            await setProductStatus(p.id, next);
            setData((d) => ({ ...d, items: d.items.map((x) => (x.id === p.id ? { ...x, status: next } : x)) }));
            getStatusCounts().then(setCounts).catch(() => {});
            setNotice({ type: 'success', text: next === 'ACTIVE' ? `Đã mở bán ${p.name}.` : `Đã ngừng bán ${p.name}.` });
        } catch (e) {
            setNotice({ type: 'error', text: errMsg(e) });
        } finally {
            setBusyId(null);
        }
    };

    const saveStock = async (p, qty) => {
        await adjustProductStock(p.id, qty - Number(p.stock ?? 0));
        setData((d) => ({ ...d, items: d.items.map((x) => (x.id === p.id ? { ...x, stock: qty } : x)) }));
        getStatusCounts().then(setCounts).catch(() => {});
        setNotice({ type: 'success', text: `Đã cập nhật tồn kho ${p.name}: ${p.stock ?? 0} → ${qty}.` });
        setStockEdit(null);
    };

    const bulkDeactivate = async () => {
        const ids = [...selected];
        const res = await Promise.allSettled(ids.map((id) => setProductStatus(id, 'INACTIVE')));
        const failed = res.filter((r) => r.status === 'rejected').length;
        setNotice(failed ? { type: 'error', text: `Có ${failed}/${ids.length} sản phẩm chưa ngừng bán được.` } : { type: 'success', text: `Đã ngừng bán ${ids.length} sản phẩm.` });
        setSelected(new Set());
        reload();
    };

    const runDelete = async () => {
        if (confirm.kind === 'one') {
            await deleteProduct(confirm.product.id);
            setNotice({ type: 'success', text: `Đã xóa ${confirm.product.name}.` });
        } else {
            const ids = [...selected];
            const res = await Promise.allSettled(ids.map((id) => deleteProduct(id)));
            const failed = res.filter((r) => r.status === 'rejected').length;
            setNotice(failed ? { type: 'error', text: `Có ${failed}/${ids.length} sản phẩm chưa xóa được.` } : { type: 'success', text: `Đã xóa ${ids.length} sản phẩm.` });
            setSelected(new Set());
        }
        setConfirm(null);
        reload();
    };

    const th = 'px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-gray-500';
    const iconBtn = 'flex h-9 w-9 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-900';

    return (
        <div>
            <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900">Quản lý sản phẩm</h1>
                    <p className="mt-1 text-gray-600">Thêm, chỉnh sửa giá, tồn kho và hình ảnh sản phẩm.</p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                    <AiReindexButton />
                    <Link to="/admin/products/new" className="inline-flex h-12 items-center gap-2 rounded-lg bg-green-600 px-5 text-base font-medium text-white hover:bg-green-700">
                        <Plus size={18} /> Thêm sản phẩm
                    </Link>
                </div>
            </div>

            {/* Tab trạng thái hoạt động chính xác */}
            <div className="no-scrollbar mt-6 flex gap-8 overflow-x-auto border-b border-gray-200">
                {TABS.map((t) => {
                    const isOutTab = t.key === 'out';
                    const on = status === t.key;
                    const c = counts?.[t.count];

                    return (
                        <button
                            key={t.key || 'all'}
                            type="button"
                            onClick={() => {
                                if (isOutTab) {
                                    navigate('/admin/products/out-of-stock');
                                } else {
                                    navigate(`/admin/products${t.key ? `?status=${t.key}` : ''}`);
                                }
                            }}
                            className={`-mb-px shrink-0 border-b-2 px-1 pb-3 text-base font-medium transition-colors ${
                                on ? 'border-green-600 text-green-700' : 'border-transparent text-gray-700 hover:text-gray-900'
                            }`}
                        >
                            {t.label}{c != null ? ` (${c})` : ''}
                        </button>
                    );
                })}
            </div>

            {notice && (
                <div role="status" className={`mt-4 rounded-lg px-4 py-2.5 text-sm ${notice.type === 'success' ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-700'}`}>
                    {notice.text}
                </div>
            )}

            <section className="mt-6 rounded-2xl border border-gray-200 bg-white">
                <div className="flex flex-wrap items-center gap-3 p-5">
                    <div className="relative min-w-[240px] flex-1 lg:max-w-[340px]">
                        <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                        <input
                            value={keyword}
                            onChange={(e) => setKeyword(e.target.value)}
                            placeholder="Tìm theo tên hoặc mô tả"
                            className="h-11 w-full rounded-lg border border-gray-300 pl-10 pr-3 text-sm placeholder:text-gray-400 focus:border-green-600 focus:outline-none focus:ring-2 focus:ring-green-500/25"
                        />
                    </div>
                    <FilterSelect value={categoryId} onChange={(v) => update({ category: v })} placeholder="Danh mục" options={categories.map((c) => ({ value: c.id, label: c.name }))} />
                    <FilterSelect value={brandId} onChange={(v) => update({ brand: v })} placeholder="Thương hiệu" options={brands.map((b) => ({ value: b.id, label: b.name }))} />
                    <FilterSelect value={price} onChange={(v) => update({ price: v })} placeholder="Khoảng giá" options={PRICE_OPTIONS} />
                    <FilterSelect value={status} onChange={(v) => update({ status: v })} placeholder="Trạng thái" options={STATUS_OPTIONS} />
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

                {selected.size > 0 && (
                    <div className="mx-5 mb-4 flex flex-wrap items-center gap-4 rounded-xl border border-green-200 bg-green-50 px-5 py-3.5">
                        <span className="text-base font-semibold text-gray-900">Đã chọn {selected.size}</span>
                        <span className="h-1 w-1 rounded-full bg-green-600" />
                        <button type="button" onClick={bulkDeactivate} className="text-sm font-medium text-green-700 hover:underline">Ngừng bán</button>
                        <span className="h-1 w-1 rounded-full bg-green-600" />
                        <button type="button" onClick={() => setConfirm({ kind: 'bulk' })} className="inline-flex items-center gap-1.5 text-sm font-medium text-red-600 hover:underline">
                            <Trash2 size={16} strokeWidth={1.5} /> Xóa
                        </button>
                        <button type="button" onClick={() => setSelected(new Set())} className="ml-auto text-sm font-medium text-gray-700 hover:text-gray-900">Bỏ chọn</button>
                    </div>
                )}

                {error ? (
                    <div className="border-t border-gray-200 py-16 text-center">
                        <p className="text-gray-700">Không tải được sản phẩm: {error}</p>
                        <button type="button" onClick={reload} className="mt-4 h-10 rounded-lg bg-green-600 px-5 text-sm font-medium text-white hover:bg-green-700">Thử lại</button>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[1100px] text-sm">
                            <thead className="bg-gray-50">
                            <tr>
                                <th className="w-12 py-3 pl-5 pr-2">
                                    <input ref={headCheck} type="checkbox" aria-label="Chọn tất cả" checked={allChecked} onChange={toggleAll} className="h-5 w-5 cursor-pointer rounded accent-green-600" />
                                </th>
                                <th className={th}>Sản phẩm</th>
                                <th className={th}>Danh mục</th>
                                <th className={th}>Thương hiệu</th>
                                <th className={th}>Giá</th>
                                <th className={th}>Tồn kho</th>
                                <th className={th}>Trạng thái</th>
                                <th className={th}>Ngày tạo</th>
                                <th className={`${th} pr-6 text-right`}>Thao tác</th>
                            </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200 border-t border-gray-200">
                            {loading ? (
                                Array.from({ length: 6 }, (_, i) => (
                                    <tr key={i}><td colSpan={9} className="px-5 py-3"><div className="h-12 animate-pulse rounded-lg bg-gray-100" /></td></tr>
                                ))
                            ) : rows.length === 0 ? (
                                <tr><td colSpan={9} className="px-6 py-16 text-center text-gray-600">{hasFilter ? 'Không có sản phẩm phù hợp với bộ lọc.' : 'Chưa có sản phẩm nào.'}</td></tr>
                            ) : (
                                rows.map((p) => {
                                    const on = selected.has(p.id);
                                    const active = p.status === 'ACTIVE';
                                    return (
                                        <tr key={p.id} className={on ? 'bg-green-50/60' : 'hover:bg-gray-50/60'}>
                                            <td className="py-3 pl-5 pr-2">
                                                <input type="checkbox" aria-label={`Chọn ${p.name}`} checked={on} onChange={() => toggleOne(p.id)} className="h-5 w-5 cursor-pointer rounded accent-green-600" />
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex items-center gap-4">
                                                    <Thumb product={p} />
                                                    <div className="min-w-0">
                                                        <p className="max-w-[280px] truncate text-base font-medium text-gray-900" title={p.name}>{p.name}</p>
                                                        {p.sku && <p className="font-mono text-xs text-gray-500">{p.sku}</p>}
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3 text-gray-600">{p.category || '—'}</td>
                                            <td className="px-4 py-3 text-gray-600">{p.brand || '—'}</td>
                                            <td className="whitespace-nowrap px-4 py-3 text-base font-medium text-gray-900">{formatPrice(p.price)}</td>
                                            <td className="px-4 py-3"><StockCell product={p} onEdit={() => setStockEdit(p)} /></td>
                                            <td className="px-4 py-3">
                                                <div className="flex items-center gap-2.5">
                                                    <Switch checked={active} disabled={busyId === p.id} onChange={() => toggleStatus(p)} label={`${active ? 'Ngừng bán' : 'Mở bán'} ${p.name}`} />
                                                    <span className={`whitespace-nowrap text-sm ${active ? 'text-gray-700' : 'text-gray-400'}`}>{active ? 'Đang bán' : 'Ngừng bán'}</span>
                                                </div>
                                            </td>
                                            <td className="whitespace-nowrap px-4 py-3 text-gray-900">{fmtDate(p.createdAt)}</td>
                                            <td className="py-3 pl-4 pr-6">
                                                <div className="flex items-center justify-end gap-1">
                                                    <Link to={`/products/${p.id}`} target="_blank" rel="noreferrer" title="Xem trên cửa hàng" aria-label="Xem trên cửa hàng" className={iconBtn}><Eye size={18} strokeWidth={1.5} /></Link>
                                                    <Link to={`/admin/products/${p.id}`} title="Sửa sản phẩm" aria-label="Sửa sản phẩm" className={iconBtn}><Pencil size={18} strokeWidth={1.5} /></Link>
                                                    <Link to={`/admin/products/${p.id}/images`} title="Quản lý hình ảnh" aria-label="Quản lý hình ảnh" className={iconBtn}>
                                                        <ImageIcon size={18} strokeWidth={1.5} />
                                                    </Link>
                                                    <button type="button" title="Xóa" aria-label={`Xóa ${p.name}`} onClick={() => setConfirm({ kind: 'one', product: p })} className={`${iconBtn} hover:!bg-red-50 hover:!text-red-600`}>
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

                {!error && (
                    <div className="flex flex-wrap items-center justify-between gap-4 border-t border-gray-200 px-6 py-4 text-sm text-gray-600">
                        <span>Hiển thị {from}–{to} trong {total} sản phẩm</span>
                        <div className="flex flex-wrap items-center gap-3">
                            <span>Số dòng/trang</span>
                            <label className="relative flex h-10 items-center rounded-lg border border-gray-300 pl-3 pr-8">
                                <select value={size} onChange={(e) => update({ size: Number(e.target.value) })} className="cursor-pointer appearance-none bg-transparent font-medium text-gray-900 focus:outline-none">
                                    {PAGE_SIZES.map((n) => <option key={n} value={n}>{n}</option>)}
                                </select>
                                <ChevronDown size={14} className="pointer-events-none absolute right-2.5 text-gray-500" />
                            </label>
                            <div className="flex items-center gap-1.5">
                                <button type="button" aria-label="Trang trước" disabled={page === 1} onClick={() => update({ page: page - 1 })} className="flex h-10 w-10 items-center justify-center rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 disabled:opacity-50"><ChevronLeft size={16} /></button>
                                {pageItems(page, totalPages).map((n, i) =>
                                    n === '…' ? (
                                        <span key={`e${i}`} className="px-1 text-gray-500">…</span>
                                    ) : (
                                        <button
                                            key={n}
                                            type="button"
                                            aria-current={n === page ? 'page' : undefined}
                                            onClick={() => update({ page: n })}
                                            className={`flex h-10 w-10 items-center justify-center rounded-lg border text-sm ${n === page ? 'border-green-600 bg-green-600 font-semibold text-white' : 'border-gray-300 text-gray-800 hover:bg-gray-50'}`}
                                        >
                                            {n}
                                        </button>
                                    )
                                )}
                                <button type="button" aria-label="Trang sau" disabled={page >= totalPages} onClick={() => update({ page: page + 1 })} className="flex h-10 w-10 items-center justify-center rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 disabled:opacity-50"><ChevronRight size={16} /></button>
                            </div>
                        </div>
                    </div>
                )}
            </section>

            {stockEdit && (
                <StockModal product={stockEdit} onSave={(qty, reason) => saveStock(stockEdit, qty, reason)} onClose={() => setStockEdit(null)} />
            )}
            {confirm && (
                <DeleteProductModal
                    product={confirm.kind === 'one' ? confirm.product : null}
                    count={selected.size}
                    onConfirm={runDelete}
                    onClose={() => setConfirm(null)}
                />
            )}
        </div>
    );
}