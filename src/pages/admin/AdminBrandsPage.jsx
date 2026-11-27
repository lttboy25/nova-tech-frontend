import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
    AlertCircle, AlertTriangle, Box, ChevronDown, ChevronLeft, ChevronRight, Loader2, Pencil, Plus, Search, Trash2, Upload, X,
} from 'lucide-react';
import Button from '../../components/Button';
import {
    createBrand, deleteBrand, listBrands, setBrandStatus, updateBrand,
} from '../../service/brandService.js';

const STATUS_FILTERS = [
    { value: 'ALL', label: 'Tất cả' },
    { value: 'ACTIVE', label: 'Đang hoạt động' },
    { value: 'INACTIVE', label: 'Ngừng hoạt động' },
    { value: 'PENDING', label: 'Chờ duyệt' },
];
const SORT_OPTIONS = [
    { value: 'createdAt-desc', label: 'Mới nhất' },
    { value: 'createdAt-asc', label: 'Cũ nhất' },
    { value: 'name-asc', label: 'Tên A → Z' },
    { value: 'name-desc', label: 'Tên Z → A' },
    { value: 'productCount-desc', label: 'Nhiều sản phẩm nhất' },
];
const PAGE_SIZES = [10, 20, 50];

const errMsg = (e) => e?.response?.data?.message || e?.message || 'Có lỗi xảy ra, vui lòng thử lại.';
const fmtDate = (v) =>
    v ? new Date(v).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '—';

/* ---------- Thành phần nhỏ ---------- */
function StatusPill({ active, pending = false }) {
    if (pending) {
        return (
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-amber-50 px-3 py-1 text-sm text-amber-700">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                Chờ duyệt
            </span>
        );
    }
    return (
        <span
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-sm ${
                active ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-600'
            }`}
        >
      <span className={`h-1.5 w-1.5 rounded-full ${active ? 'bg-green-500' : 'bg-gray-400'}`} />
            {active ? 'Đang hoạt động' : 'Ngừng hoạt động'}
    </span>
    );
}

function IconBtn({ label, danger, disabled, children, ...props }) {
    return (
        <button
            type="button"
            title={label}
            aria-label={label}
            disabled={disabled}
            className={`flex h-9 w-9 items-center justify-center rounded-lg transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                danger ? 'text-gray-500 hover:bg-red-50 hover:text-red-600' : 'text-gray-500 hover:bg-gray-100 hover:text-gray-900'
            }`}
            {...props}
        >
            {children}
        </button>
    );
}

function LogoBox({ brand }) {
    const [failed, setFailed] = useState(false);
    useEffect(() => setFailed(false), [brand.logo]);
    return (
        <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-xl border border-gray-200 bg-gray-50">
            {brand.logo && !failed ? (
                <img src={brand.logo} alt={brand.name} onError={() => { console.warn('[Logo lỗi] không tải được ảnh:', brand.logo); setFailed(true); }} className="h-full w-full object-contain p-1.5" />
            ) : (
                <span className="text-[11px] font-extrabold tracking-wide text-gray-500">{(brand.name || '?').slice(0, 4)}</span>
            )}
        </div>
    );
}

function Modal({ title, onClose, children }) {
    useEffect(() => {
        const onKey = (e) => e.key === 'Escape' && onClose();
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [onClose]);

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/40 p-4"
            onMouseDown={(e) => e.target === e.currentTarget && onClose()}
        >
            <div role="dialog" aria-modal="true" aria-label={title} className="w-full max-w-lg rounded-2xl bg-white shadow-xl">
                <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
                    <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
                    <button type="button" aria-label="Đóng" onClick={onClose} className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100">
                        <X size={18} />
                    </button>
                </div>
                {children}
            </div>
        </div>
    );
}

const inputCls =
    'w-full rounded-lg border border-gray-300 px-3 text-sm placeholder:text-gray-400 focus:border-green-600 focus:outline-none focus:ring-2 focus:ring-green-500/25';

const fmtSize = (bytes) =>
    bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1048576).toFixed(1)} MB`;

const LOGO_TYPES = ['image/png', 'image/svg+xml', 'image/jpeg', 'image/webp'];
const LOGO_MAX_SIZE = 2 * 1024 * 1024; // 2MB

const STATUS_OPTIONS = [
    { value: 'ACTIVE', label: 'Đang hoạt động' },
    { value: 'INACTIVE', label: 'Ngừng hoạt động' },
];

function BrandFormModal({ brand, existingNames, onSubmit, onClose }) {
    const editing = Boolean(brand);
    const fileRef = useRef(null);
    const [form, setForm] = useState({ name: brand?.name ?? '', description: brand?.description ?? '' });
    const [status, setStatus] = useState(brand?.status ?? 'ACTIVE');
    const [file, setFile] = useState(null);
    const [removeLogo, setRemoveLogo] = useState(false);
    const [preview, setPreview] = useState('');
    const [imgFailed, setImgFailed] = useState(false);
    const [dragOver, setDragOver] = useState(false);
    const [logoError, setLogoError] = useState('');
    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);
    const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

    useEffect(() => {
        if (!file) { setPreview(''); return undefined; }
        const url = URL.createObjectURL(file);
        setPreview(url);
        return () => URL.revokeObjectURL(url);
    }, [file]);

    useEffect(() => {
        const onKey = (e) => e.key === 'Escape' && !saving && onClose();
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [saving, onClose]);

    const currentLogo = !removeLogo ? brand?.logo : '';
    const logoSrc = preview || currentLogo || '';
    const hasLogo = Boolean(logoSrc);
    useEffect(() => setImgFailed(false), [logoSrc]);

    const fileName = file
        ? file.name
        : currentLogo
            ? decodeURIComponent(currentLogo.split('?')[0].split('/').pop() || '')
            : '';
    const fileMeta = file
        ? `${fmtSize(file.size)} · Sẽ tải lên khi lưu`
        : currentLogo
            ? `Cập nhật ${fmtDate(brand?.updatedAt ?? brand?.createdAt)}`
            : '';

    const acceptFile = (f) => {
        if (!f) return;
        if (!LOGO_TYPES.includes(f.type)) return setLogoError('Chỉ nhận ảnh PNG, JPG hoặc SVG.');
        if (f.size > LOGO_MAX_SIZE) return setLogoError('Logo tối đa 2MB.');
        setLogoError('');
        setFile(f);
        setRemoveLogo(false);
    };
    const pickFile = (e) => {
        acceptFile(e.target.files?.[0]);
        e.target.value = '';
    };
    const onDrop = (e) => {
        e.preventDefault();
        setDragOver(false);
        acceptFile(e.dataTransfer.files?.[0]);
    };
    const clearLogo = () => {
        if (file) setFile(null);                 // bỏ ảnh vừa chọn, quay về logo hiện tại
        else if (brand?.logo) setRemoveLogo(true); // xóa logo hiện tại
    };

    const submit = async (e) => {
        e.preventDefault();
        const name = form.name.trim();
        if (!name) return setError('Vui lòng nhập tên thương hiệu.');
        if (existingNames.includes(name.toLowerCase())) return setError('Tên thương hiệu đã tồn tại.');
        setSaving(true);
        setError('');
        try {
            await onSubmit({ name, description: form.description.trim(), file, removeLogo, status });
        } catch (err) {
            setError(errMsg(err));
            setSaving(false);
        }
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/40 p-4"
            onMouseDown={(e) => e.target === e.currentTarget && !saving && onClose()}
        >
            <form
                onSubmit={submit}
                role="dialog"
                aria-modal="true"
                aria-label={editing ? 'Sửa thương hiệu' : 'Thêm thương hiệu'}
                className="max-h-[calc(100vh-2rem)] w-full max-w-[600px] overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
            >
                <div className="flex items-center justify-between">
                    <h2 className="text-2xl font-semibold text-gray-900">{editing ? 'Sửa thương hiệu' : 'Thêm thương hiệu'}</h2>
                    <button
                        type="button"
                        aria-label="Đóng"
                        onClick={onClose}
                        disabled={saving}
                        className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 disabled:opacity-50"
                    >
                        <X size={20} />
                    </button>
                </div>

                <div className="mt-5 space-y-5">
                    <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-gray-900">
              Tên thương hiệu <span className="text-red-600">*</span>
            </span>
                        <input value={form.name} onChange={set('name')} maxLength={255} autoFocus className={`${inputCls} h-12`} placeholder="Ví dụ: ASUS" />
                    </label>

                    <label className="block">
                        <span className="mb-1.5 block text-sm font-medium text-gray-900">Mô tả</span>
                        <textarea value={form.description} onChange={set('description')} rows={3} maxLength={2000} className={`${inputCls} py-3`} placeholder="Mô tả ngắn về thương hiệu" />
                    </label>

                    {/* Logo */}
                    <div>
                        <span className="mb-1.5 block text-sm font-medium text-gray-900">Logo</span>

                        {hasLogo ? (
                            <div className="flex items-center gap-5 rounded-xl border border-gray-200 p-5">
                                <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-gray-200 bg-gray-50 p-2">
                                    {!imgFailed ? (
                                        <img src={logoSrc} alt="Logo" onError={() => setImgFailed(true)} className="h-full w-full object-contain" />
                                    ) : (
                                        <span className="break-all text-center text-lg font-extrabold uppercase tracking-wider text-gray-500">
                      {(form.name || '?').slice(0, 4)}
                    </span>
                                    )}
                                </div>
                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-lg font-medium text-gray-900" title={fileName}>{fileName}</p>
                                    <p className="mt-0.5 text-sm text-gray-500">{fileMeta}</p>
                                    <div className="mt-3 flex flex-wrap gap-2">
                                        <button
                                            type="button"
                                            onClick={() => fileRef.current?.click()}
                                            className="inline-flex h-10 items-center gap-2 rounded-lg border border-gray-300 bg-white px-3.5 text-sm font-medium text-gray-900 hover:bg-gray-50"
                                        >
                                            <Upload size={16} strokeWidth={1.75} /> Thay ảnh
                                        </button>
                                        <button
                                            type="button"
                                            onClick={clearLogo}
                                            className="inline-flex h-10 items-center rounded-lg border border-red-200 bg-white px-3.5 text-sm font-medium text-red-600 hover:bg-red-50"
                                        >
                                            Xóa ảnh
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div
                                role="button"
                                tabIndex={0}
                                onClick={() => fileRef.current?.click()}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter' || e.key === ' ') {
                                        e.preventDefault();
                                        fileRef.current?.click();
                                    }
                                }}
                                onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                                onDragLeave={() => setDragOver(false)}
                                onDrop={onDrop}
                                className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors ${
                                    dragOver ? 'border-green-600 bg-green-50' : 'border-gray-300 bg-gray-50 hover:border-green-500'
                                }`}
                            >
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-green-50 text-green-600">
                  <Upload size={24} strokeWidth={1.5} />
                </span>
                                <p className="mt-4 text-lg text-gray-900">
                                    Kéo thả logo vào đây hoặc <span className="font-medium text-green-600">chọn tệp</span>
                                </p>
                                <p className="mt-1 text-sm text-gray-500">PNG/JPG/SVG, tối đa 2MB</p>
                            </div>
                        )}

                        <input ref={fileRef} type="file" accept={LOGO_TYPES.join(',')} onChange={pickFile} className="hidden" />
                        {logoError && <p role="alert" className="mt-2 text-sm text-red-600">{logoError}</p>}
                    </div>

                    {/* Trạng thái */}
                    <fieldset>
                        <legend className="mb-1.5 text-sm font-medium text-gray-900">Trạng thái</legend>
                        <div className="grid gap-3 sm:grid-cols-2">
                            {STATUS_OPTIONS.map((o) => (
                                <label
                                    key={o.value}
                                    className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3.5 transition-colors ${
                                        status === o.value ? 'border-green-600 bg-green-50' : 'border-gray-200 bg-white hover:bg-gray-50'
                                    }`}
                                >
                                    <input
                                        type="radio"
                                        name="brand-status"
                                        value={o.value}
                                        checked={status === o.value}
                                        onChange={() => setStatus(o.value)}
                                        className="h-5 w-5 shrink-0 accent-green-600"
                                    />
                                    <span>
                    <span className="block text-base font-medium text-gray-900">{o.value}</span>
                    <span className="block text-sm text-gray-600">{o.label}</span>
                  </span>
                                </label>
                            ))}
                        </div>
                    </fieldset>

                    {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
                </div>

                <div className="mt-6 flex justify-end gap-3">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={saving}
                        className="h-11 rounded-lg border border-gray-300 bg-white px-5 text-sm font-medium text-gray-900 hover:bg-gray-50 disabled:opacity-60"
                    >
                        Hủy
                    </button>
                    <button
                        type="submit"
                        disabled={saving}
                        className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-green-600 px-6 text-sm font-medium text-white hover:bg-green-700 active:bg-green-800 disabled:opacity-60"
                    >
                        {saving && <Loader2 size={16} className="animate-spin" />}
                        Lưu
                    </button>
                </div>
            </form>
        </div>
    );
}

function ConfirmDelete({ brand, onConfirm, onClose }) {
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const run = async () => {
        setBusy(true);
        setError('');
        try {
            await onConfirm();
        } catch (e) {
            setError(errMsg(e));
            setBusy(false);
        }
    };
    return (
        <Modal title="Xóa thương hiệu" onClose={busy ? () => {} : onClose}>
            <div className="px-6 py-5 text-sm text-gray-700">
                Bạn chắc chắn muốn xóa thương hiệu <b className="text-gray-900">{brand.name}</b>? Thao tác này không thể hoàn tác.
                {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-red-700">{error}</p>}
            </div>
            <div className="flex justify-end gap-3 border-t border-gray-200 px-6 py-4">
                <Button variant="secondary" onClick={onClose} disabled={busy}>Hủy</Button>
                <button
                    type="button"
                    onClick={run}
                    disabled={busy}
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-red-600 px-4 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60"
                >
                    {busy && <Loader2 size={16} className="animate-spin" />} Xóa
                </button>
            </div>
        </Modal>
    );
}

function DeactivateModal({ brand, onConfirm, onClose }) {
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const count = brand.productCount ?? 0;

    useEffect(() => {
        const onKey = (e) => e.key === 'Escape' && !busy && onClose();
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [busy, onClose]);

    const run = async () => {
        setBusy(true);
        setError('');
        try {
            await onConfirm();
        } catch (e) {
            setError(errMsg(e));
            setBusy(false);
        }
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/40 p-4"
            onMouseDown={(e) => e.target === e.currentTarget && !busy && onClose()}
        >
            <div
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="deactivate-title"
                aria-describedby="deactivate-desc"
                className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl"
            >
                <div className="flex gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-amber-50 text-amber-500">
            <AlertTriangle size={24} strokeWidth={1.5} />
          </span>
                    <div className="min-w-0">
                        <h2 id="deactivate-title" className="text-xl font-semibold text-gray-900">
                            Vô hiệu hóa thương hiệu {brand.name}?
                        </h2>
                        <p id="deactivate-desc" className="mt-2 text-base leading-6 text-gray-600">
                            {count > 0 ? `${count} sản phẩm của ${brand.name}` : `Thương hiệu ${brand.name}`} sẽ bị ẩn khỏi cửa hàng
                            cho đến khi bạn kích hoạt lại. Đơn hàng đã đặt không bị ảnh hưởng.
                        </p>
                        {error && (
                            <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
                        )}
                    </div>
                </div>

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
                        {busy && <Loader2 size={16} className="animate-spin" />}
                        Vô hiệu hóa
                    </button>
                </div>
            </div>
        </div>
    );
}

function DeleteBlockedToast({ info, onClose }) {
    return (
        <div
            role="alert"
            className="fixed right-6 top-24 z-50 flex w-[calc(100%-3rem)] max-w-sm items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 shadow-lg"
        >
            <AlertCircle size={24} strokeWidth={1.5} className="mt-0.5 shrink-0 text-red-600" />
            <div className="min-w-0 flex-1">
                <p className="text-base font-semibold text-gray-900">Không thể xóa thương hiệu</p>
                <p className="mt-0.5 text-sm text-gray-700">
                    Thương hiệu {info.name} còn {info.count} sản phẩm.
                </p>
            </div>
            <button
                type="button"
                aria-label="Đóng thông báo"
                onClick={onClose}
                className="rounded-md p-1 text-gray-500 hover:bg-red-100 hover:text-gray-700"
            >
                <X size={16} />
            </button>
        </div>
    );
}

/* ---------- Trang chính ---------- */
export default function AdminBrandsPage() {
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [reloadKey, setReloadKey] = useState(0);

    const [keyword, setKeyword] = useState('');
    const [status, setStatus] = useState('ALL');
    const [sort, setSort] = useState('createdAt-desc');
    const [size, setSize] = useState(20);
    const [page, setPage] = useState(1);

    const [form, setForm] = useState(null);        // null | { brand?: obj }  (mở modal thêm/sửa)
    const [deleting, setDeleting] = useState(null); // brand đang xác nhận xóa
    const [deactivating, setDeactivating] = useState(null); // brand đang xác nhận vô hiệu hóa
    const [blocked, setBlocked] = useState(null); // { id, name, count } khi xóa bị chặn vì còn sản phẩm
    const [busyId, setBusyId] = useState(null);    // dòng đang đổi trạng thái
    const [notice, setNotice] = useState(null);    // { type: 'success'|'error', text }

    useEffect(() => {
        let cancelled = false;
        setLoading(true);
        setError('');
        listBrands()
            .then((list) => !cancelled && setItems(list))
            .catch((e) => !cancelled && setError(errMsg(e)))
            .finally(() => !cancelled && setLoading(false));
        return () => { cancelled = true; };
    }, [reloadKey]);

    useEffect(() => {
        if (!notice) return undefined;
        const t = setTimeout(() => setNotice(null), 4000);
        return () => clearTimeout(t);
    }, [notice]);

    useEffect(() => {
        if (!blocked) return undefined;
        const t = setTimeout(() => setBlocked(null), 5000);
        return () => clearTimeout(t);
    }, [blocked]);

    const reload = () => setReloadKey((k) => k + 1);

    const filtered = useMemo(() => {
        const kw = keyword.trim().toLowerCase();
        const [key, dir] = sort.split('-');
        const sign = dir === 'asc' ? 1 : -1;
        const val = (b) => (key === 'name' ? (b.name ?? '').toLowerCase() : key === 'createdAt' ? new Date(b.createdAt ?? 0).getTime() : Number(b[key] ?? 0));
        return items
            .filter((b) => (!kw || b.name?.toLowerCase().includes(kw)) && (status === 'ALL' || b.status === status))
            .sort((a, b) => {
                const x = val(a), y = val(b);
                if (key === 'name') return sign * x.localeCompare(y, 'vi');
                return sign * (x - y);
            });
    }, [items, keyword, status, sort]);

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / size));
    const safePage = Math.min(page, totalPages);
    const rows = filtered.slice((safePage - 1) * size, safePage * size);
    const from = total === 0 ? 0 : (safePage - 1) * size + 1;
    const to = Math.min(safePage * size, total);

    const existingNames = items
        .filter((b) => b.id !== form?.brand?.id)
        .map((b) => b.name?.toLowerCase());

    const handleSave = async (body) => {
        const { status: nextStatus, ...data } = body;
        if (form.brand) {
            await updateBrand(form.brand.id, data);
            // BrandRequest không có status -> đổi trạng thái bằng activate/deactivate
            if (nextStatus !== form.brand.status) await setBrandStatus(form.brand.id, nextStatus);
            setNotice({ type: 'success', text: 'Đã cập nhật thương hiệu.' });
        } else {
            const created = await createBrand(data);
            const newId = created?.brandId ?? created?.id;
            if (nextStatus === 'INACTIVE' && newId) await setBrandStatus(newId, 'INACTIVE');
            setNotice({ type: 'success', text: 'Đã thêm thương hiệu mới.' });
        }
        setForm(null);
        reload();
    };

    const toggleStatus = async (b) => {
        const next = b.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
        setBusyId(b.id);
        try {
            await setBrandStatus(b.id, next);
            setItems((list) => list.map((x) => (x.id === b.id ? { ...x, status: next } : x)));
            setNotice({ type: 'success', text: next === 'ACTIVE' ? `Đã kích hoạt ${b.name}.` : `Đã vô hiệu hóa ${b.name}.` });
        } catch (e) {
            setNotice({ type: 'error', text: errMsg(e) });
        } finally {
            setBusyId(null);
        }
    };

    const requestDelete = (b) => {
        const count = b.productCount ?? 0;
        if (count > 0) setBlocked({ id: b.id, name: b.name, count });
        else setDeleting(b);
    };

    const confirmDeactivate = async () => {
        const b = deactivating;
        await setBrandStatus(b.id, 'INACTIVE');
        setItems((list) => list.map((x) => (x.id === b.id ? { ...x, status: 'INACTIVE' } : x)));
        setNotice({ type: 'success', text: `Đã vô hiệu hóa ${b.name}.` });
        setDeactivating(null);
    };

    const handleDelete = async () => {
        await deleteBrand(deleting.id);
        setNotice({ type: 'success', text: `Đã xóa thương hiệu ${deleting.name}.` });
        setDeleting(null);
        reload();
    };

    const th = 'px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-gray-500';

    return (
        <div>
            <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900">Quản lý thương hiệu</h1>
                    <p className="mt-1 text-gray-600">Quản lý các thương hiệu đang phân phối tại NOVATECH.</p>
                </div>
                <Button size="l" icon={Plus} onClick={() => setForm({})}>Thêm thương hiệu</Button>
            </div>

            {notice && (
                <div
                    role="status"
                    className={`mt-4 rounded-lg px-4 py-2.5 text-sm ${
                        notice.type === 'success' ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-700'
                    }`}
                >
                    {notice.text}
                </div>
            )}

            <section className="mt-6 rounded-2xl border border-gray-200 bg-white">
                {/* Bộ lọc */}
                <div className="flex flex-wrap items-center gap-3 p-5">
                    <div className="relative min-w-[240px] flex-1 sm:max-w-[400px]">
                        <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                        <input
                            value={keyword}
                            onChange={(e) => { setKeyword(e.target.value); setPage(1); }}
                            placeholder="Tìm theo tên thương hiệu"
                            className="h-11 w-full rounded-lg border border-gray-300 pl-10 pr-3 text-sm placeholder:text-gray-400 focus:border-green-600 focus:outline-none focus:ring-2 focus:ring-green-500/25"
                        />
                    </div>
                    <label className="relative flex h-11 items-center rounded-lg border border-gray-300 pl-4 pr-9 text-sm">
                        Trạng thái:&nbsp;
                        <select
                            value={status}
                            onChange={(e) => { setStatus(e.target.value); setPage(1); }}
                            className="cursor-pointer appearance-none bg-transparent pr-1 font-medium text-gray-900 focus:outline-none"
                        >
                            {STATUS_FILTERS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                        </select>
                        <ChevronDown size={16} className="pointer-events-none absolute right-3 text-gray-500" />
                    </label>
                    <label className="relative flex h-11 items-center rounded-lg border border-gray-300 pl-4 pr-9 text-sm">
                        Sắp xếp:&nbsp;
                        <select
                            aria-label="Sắp xếp"
                            value={sort}
                            onChange={(e) => { setSort(e.target.value); setPage(1); }}
                            className="cursor-pointer appearance-none bg-transparent pr-1 font-medium text-gray-900 focus:outline-none"
                        >
                            {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                        </select>
                        <ChevronDown size={16} className="pointer-events-none absolute right-3 text-gray-500" />
                    </label>
                </div>

                {/* Bảng */}
                {error ? (
                    <div className="border-t border-gray-200 py-16 text-center">
                        <p className="text-gray-700">Không tải được thương hiệu: {error}</p>
                        <Button className="mt-4" onClick={reload}>Thử lại</Button>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[960px] text-sm">
                            <thead className="bg-gray-50">
                            <tr>
                                <th className={`${th} pl-6`}>Logo</th>
                                <th className={th}>Tên</th>
                                <th className={th}>Mô tả</th>
                                <th className={th}>Số SP</th>
                                <th className={th}>Trạng thái</th>
                                <th className={th}>Ngày tạo</th>
                                <th className={`${th} pr-6 text-right`}>Thao tác</th>
                            </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200 border-t border-gray-200">
                            {loading ? (
                                Array.from({ length: 6 }, (_, i) => (
                                    <tr key={i}>
                                        <td colSpan={7} className="px-6 py-4"><div className="h-12 animate-pulse rounded-lg bg-gray-100" /></td>
                                    </tr>
                                ))
                            ) : rows.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="px-6 py-16 text-center text-gray-600">
                                        {items.length === 0 ? 'Chưa có thương hiệu nào.' : 'Không tìm thấy thương hiệu phù hợp.'}
                                    </td>
                                </tr>
                            ) : (
                                rows.map((b) => {
                                    const active = b.status === 'ACTIVE';
                                    const count = b.productCount ?? 0;
                                    return (
                                        <tr key={b.id} className={`transition-colors ${blocked?.id === b.id ? 'bg-red-50' : 'hover:bg-gray-50/60'}`}>
                                            <td className="py-3.5 pl-6 pr-4"><LogoBox brand={b} /></td>
                                            <td className="px-4 py-3.5 text-base font-medium text-gray-900">{b.name || '—'}</td>
                                            <td className="max-w-[300px] px-4 py-3.5 text-gray-600">
                                                <span className="block truncate" title={b.description}>{b.description || '—'}</span>
                                            </td>
                                            <td className="px-4 py-3.5 text-base text-gray-900">{count}</td>
                                            <td className="px-4 py-3.5">
                                                <div className="flex items-center gap-2">
                                                    <StatusPill active={active} pending={b.status === 'PENDING'} />
                                                    <button
                                                        type="button"
                                                        disabled={busyId === b.id}
                                                        onClick={() => (active ? setDeactivating(b) : toggleStatus(b))}
                                                        className={`inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 text-sm font-medium transition-colors disabled:opacity-60 ${
                                                            active
                                                                ? 'border-gray-300 bg-white text-gray-900 hover:bg-gray-50'
                                                                : 'border-green-200 bg-green-50 text-green-700 hover:bg-green-100'
                                                        }`}
                                                    >
                                                        {busyId === b.id && <Loader2 size={14} className="animate-spin" />}
                                                        {active ? 'Vô hiệu hóa' : 'Kích hoạt'}
                                                    </button>
                                                </div>
                                            </td>
                                            <td className="whitespace-nowrap px-4 py-3.5 text-gray-900">{fmtDate(b.createdAt)}</td>
                                            <td className="py-3.5 pl-4 pr-6">
                                                <div className="flex items-center justify-end gap-1">
                                                    <Link
                                                        to={`/admin/brands/${b.id}/products`}
                                                        title="Xem sản phẩm"
                                                        aria-label={`Xem sản phẩm của ${b.name}`}
                                                        className="flex h-9 w-9 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-900"
                                                    >
                                                        <Box size={18} strokeWidth={1.5} />
                                                    </Link>
                                                    <IconBtn label="Sửa" onClick={() => setForm({ brand: b })}><Pencil size={18} strokeWidth={1.5} /></IconBtn>
                                                    <IconBtn
                                                        label="Xóa"
                                                        danger
                                                        onClick={() => requestDelete(b)}
                                                    >
                                                        <Trash2 size={18} strokeWidth={1.5} />
                                                    </IconBtn>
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
                        <span>Hiển thị {from}–{to} trong {total} thương hiệu</span>
                        <div className="flex items-center gap-3">
                            <span>Số dòng/trang</span>
                            <label className="relative flex h-10 items-center rounded-lg border border-gray-300 pl-3 pr-8">
                                <select
                                    value={size}
                                    onChange={(e) => { setSize(Number(e.target.value)); setPage(1); }}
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
                                    disabled={safePage === 1}
                                    onClick={() => setPage(safePage - 1)}
                                    className="flex h-10 w-10 items-center justify-center rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                                >
                                    <ChevronLeft size={16} />
                                </button>
                                {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
                                    <button
                                        key={n}
                                        type="button"
                                        aria-current={n === safePage ? 'page' : undefined}
                                        onClick={() => setPage(n)}
                                        className={`flex h-10 w-10 items-center justify-center rounded-lg border text-sm ${
                                            n === safePage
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
                                    disabled={safePage === totalPages}
                                    onClick={() => setPage(safePage + 1)}
                                    className="flex h-10 w-10 items-center justify-center rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                                >
                                    <ChevronRight size={16} />
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </section>

            {form && (
                <BrandFormModal brand={form.brand} existingNames={existingNames} onSubmit={handleSave} onClose={() => setForm(null)} />
            )}
            {blocked && <DeleteBlockedToast info={blocked} onClose={() => setBlocked(null)} />}
            {deactivating && (
                <DeactivateModal brand={deactivating} onConfirm={confirmDeactivate} onClose={() => setDeactivating(null)} />
            )}
            {deleting && <ConfirmDelete brand={deleting} onConfirm={handleDelete} onClose={() => setDeleting(null)} />}
        </div>
    );
}