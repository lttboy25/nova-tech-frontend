import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
    AlertCircle, Bold, ChevronDown, ChevronRight, Italic, Link2, List, Loader2, Plus, Trash2, Underline, Upload, X,
} from 'lucide-react';
import { getBrands, getCategories } from '../../service/productApi';
import {
    adjustProductStock, createProduct, getAdminProduct, setProductStatus, updateProduct,
} from '../../service/productAdminService';

/* ------------------------------------------------------------------
   /admin/products/new  và  /admin/products/:id   (MANAGER)
   - Tạo / sửa: multipart "product" (JSON) + "images" (file)  -> xem productAdminService
   - Tồn kho đổi qua PATCH /products/{id}/stock (nhập kho / xuất bán, BE tự cộng trừ)
   - Trạng thái đổi qua activate / deactivate
------------------------------------------------------------------- */
const IMG_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
const IMG_MAX = 5 * 1024 * 1024;

const flatten = (cats) => cats.flatMap((c) => [c, ...flatten(c.children ?? [])]);
const uid = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const fmtDateTime = (v) => {
    if (!v) return '';
    const d = new Date(v);
    const p = (n) => String(n).padStart(2, '0');
    return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
};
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

const VALIDATION_MSG = 'Vui lòng kiểm tra lại các trường được đánh dấu màu đỏ trước khi lưu.';

const inputCls =
    'w-full rounded-lg border border-gray-300 bg-white px-4 text-base text-gray-900 placeholder:text-gray-400 focus:border-green-600 focus:outline-none focus:ring-2 focus:ring-green-500/25';

/* ---------- Thành phần nhỏ ---------- */
function Card({ title, id, children }) {
    return (
        <section id={id} className="scroll-mt-24 rounded-2xl border border-gray-200 bg-white p-6">
            <h2 className="text-xl font-semibold text-gray-900">{title}</h2>
            <div className="mt-5 space-y-5">{children}</div>
        </section>
    );
}

function Field({ label, required, hint, error, children }) {
    return (
        <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-900">
                {label} {required && <span className="text-red-600">*</span>}
            </label>
            {children}
            {error ? (
                <p role="alert" className="mt-1.5 flex items-center gap-1.5 text-sm text-red-600">
                    <AlertCircle size={15} strokeWidth={1.75} className="shrink-0" /> {error}
                </p>
            ) : (
                hint && <p className="mt-1.5 text-sm text-gray-500">{hint}</p>
            )}
        </div>
    );
}

function SelectBox({ value, onChange, placeholder, options, invalid }) {
    return (
        <span className={`relative flex h-12 items-center rounded-lg border bg-white pl-4 pr-10 ${invalid ? 'border-red-500' : 'border-gray-300'}`}>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="w-full cursor-pointer appearance-none bg-transparent text-base text-gray-900 focus:outline-none">
        <option value="">{placeholder}</option>
          {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      <ChevronDown size={18} className="pointer-events-none absolute right-3.5 text-gray-500" />
    </span>
    );
}

function MoneyInput({ value, onChange, invalid, allowNegative, ...props }) {
    const str = String(value ?? '');
    const neg = str.startsWith('-');
    const digits = str.replace(/\D/g, '');
    const display = digits ? `${neg ? '-' : ''}${new Intl.NumberFormat('vi-VN').format(Number(digits))}` : neg ? '-' : '';
    return (
        <input
            inputMode="numeric"
            value={display}
            onChange={(e) => {
                const raw = e.target.value;
                const d = raw.replace(/\D/g, '');
                onChange(allowNegative && raw.trim().startsWith('-') ? `-${d}` : d);
            }}
            className={`${inputCls} h-12 ${invalid ? '!border-red-500' : ''}`}
            {...props}
        />
    );
}

function RichTextEditor({ value, onChange }) {
    const ref = useRef(null);

    useEffect(() => {
        if (ref.current && ref.current.innerHTML !== value) ref.current.innerHTML = value || '';
    }, [value]);

    const exec = (cmd, arg) => {
        ref.current?.focus();
        document.execCommand(cmd, false, arg);
        onChange(ref.current?.innerHTML ?? '');
    };
    const addLink = () => {
        const url = window.prompt('Nhập đường dẫn (https://...)');
        if (url && /^(https?:\/\/|mailto:)/i.test(url.trim())) exec('createLink', url.trim());
    };

    const btn = 'flex h-9 w-9 items-center justify-center rounded-md text-gray-600 hover:bg-gray-200 hover:text-gray-900';
    const tools = [
        ['Đậm', Bold, () => exec('bold')],
        ['Nghiêng', Italic, () => exec('italic')],
        ['Gạch chân', Underline, () => exec('underline')],
        ['Danh sách', List, () => exec('insertUnorderedList')],
        ['Chèn liên kết', Link2, addLink],
    ];

    return (
        <div className="overflow-hidden rounded-lg border border-gray-300 focus-within:border-green-600 focus-within:ring-2 focus-within:ring-green-500/25">
            <div className="flex gap-1 border-b border-gray-200 bg-gray-50 px-3 py-2">
                {tools.map(([label, Icon, fn]) => (
                    <button key={label} type="button" title={label} aria-label={label} onMouseDown={(e) => e.preventDefault()} onClick={fn} className={btn}>
                        <Icon size={18} strokeWidth={1.75} />
                    </button>
                ))}
            </div>
            <div
                ref={ref}
                contentEditable
                suppressContentEditableWarning
                role="textbox"
                aria-multiline="true"
                aria-label="Mô tả"
                data-placeholder="Mô tả chi tiết sản phẩm..."
                onInput={(e) => onChange(e.currentTarget.innerHTML)}
                className="min-h-[170px] px-4 py-3 text-base leading-7 text-gray-900 focus:outline-none empty:before:text-gray-400 empty:before:content-[attr(data-placeholder)] [&_a]:text-green-700 [&_a]:underline [&_ul]:list-disc [&_ul]:pl-5"
            />
        </div>
    );
}

/* ---------- Trang chính ---------- */
export default function AdminProductFormPage() {
    const { id } = useParams();
    const editing = Boolean(id);
    const navigate = useNavigate();
    const [params] = useSearchParams();

    const [categories, setCategories] = useState([]);
    const [brands, setBrands] = useState([]);
    const [loading, setLoading] = useState(editing);
    const [loadError, setLoadError] = useState('');
    const [initial, setInitial] = useState(null);

    const [name, setName] = useState('');
    const [sku, setSku] = useState('');
    const [description, setDescription] = useState('');
    const [specs, setSpecs] = useState(() => [
        { id: uid(), key: '', value: '' },
        { id: uid(), key: '', value: '' },
    ]);
    const [images, setImages] = useState([]); // { key, url, file? }
    const [categoryId, setCategoryId] = useState('');
    const [brandId, setBrandId] = useState(params.get('brand') ?? '');
    const [price, setPrice] = useState('');
    const [oldPrice, setOldPrice] = useState('');
    const [stock, setStock] = useState('');
    const [status, setStatus] = useState('ACTIVE');

    const [errors, setErrors] = useState({});
    const [formError, setFormError] = useState('');
    const [saving, setSaving] = useState(''); // '' | 'draft' | 'save'
    const [dragOver, setDragOver] = useState(false);
    const [imgError, setImgError] = useState('');
    const fileRef = useRef(null);
    const imagesRef = useRef([]);
    imagesRef.current = images;

    useEffect(() => {
        getCategories().then((c) => setCategories(flatten(c))).catch(() => {});
        getBrands().then(setBrands).catch(() => {});
        return () => imagesRef.current.forEach((i) => i.file && URL.revokeObjectURL(i.url));
    }, []);

    useEffect(() => {
        if (!editing) return undefined;
        let cancelled = false;
        setLoading(true);
        setLoadError('');
        getAdminProduct(id)
            .then((p) => {
                if (cancelled) return;
                setInitial(p);
                setName(p.name);
                setSku(p.sku);
                setDescription(p.description);
                setSpecs(p.specs.length ? p.specs.map((s) => ({ id: uid(), ...s })) : [{ id: uid(), key: '', value: '' }]);
                setImages(p.images.map((url) => ({ key: uid(), url })));
                setCategoryId(String(p.categoryId ?? ''));
                setBrandId(String(p.brandId ?? ''));
                setPrice(p.price ? String(p.price) : '');
                setOldPrice(p.oldPrice ? String(p.oldPrice) : '');
                setStock(String(p.stock ?? 0));
                setStatus(p.status);
            })
            .catch((e) => !cancelled && setLoadError(errMsg(e)))
            .finally(() => !cancelled && setLoading(false));
        return () => { cancelled = true; };
    }, [id, editing]);

    useEffect(() => {
        if (!loading && params.get('tab') === 'images') document.getElementById('images')?.scrollIntoView({ behavior: 'smooth' });
    }, [loading, params]);

    const clearErr = (k) => setErrors((prev) => (prev[k] ? { ...prev, [k]: undefined } : prev));
    useEffect(() => {
        if (formError === VALIDATION_MSG && !Object.values(errors).some(Boolean)) setFormError('');
    }, [errors, formError]);

    /* --- hình ảnh --- */
    const addFiles = (list) => {
        const added = [];
        let bad = '';
        Array.from(list ?? []).forEach((f) => {
            if (!IMG_TYPES.includes(f.type)) bad = 'Chỉ nhận ảnh PNG, JPG hoặc WEBP.';
            else if (f.size > IMG_MAX) bad = 'Mỗi ảnh tối đa 5MB.';
            else added.push({ key: uid(), url: URL.createObjectURL(f), file: f });
        });
        setImgError(bad);
        if (added.length) setImages((prev) => [...prev, ...added]);
    };
    const removeImage = (key) =>
        setImages((prev) => {
            const gone = prev.find((i) => i.key === key);
            if (gone?.file) URL.revokeObjectURL(gone.url);
            return prev.filter((i) => i.key !== key);
        });
    const makePrimary = (key) =>
        setImages((prev) => {
            const item = prev.find((i) => i.key === key);
            return item ? [item, ...prev.filter((i) => i.key !== key)] : prev;
        });

    /* --- thông số --- */
    const setSpec = (sid, field, v) => setSpecs((rows) => rows.map((r) => (r.id === sid ? { ...r, [field]: v } : r)));
    const removeSpec = (sid) => setSpecs((rows) => (rows.length > 1 ? rows.filter((r) => r.id !== sid) : [{ id: uid(), key: '', value: '' }]));

    /* --- lưu --- */
    const validate = () => {
        const e = {};
        if (!name.trim()) e.name = 'Vui lòng nhập tên sản phẩm';
        if (!categoryId) e.categoryId = 'Vui lòng chọn danh mục';
        if (!brandId) e.brandId = 'Vui lòng chọn thương hiệu';
        if (price === '') e.price = 'Vui lòng nhập giá bán';
        else if (!(Number(price) > 0)) e.price = 'Giá bán phải lớn hơn 0';
        if (stock === '') e.stock = 'Vui lòng nhập số lượng tồn kho';
        else if (!Number.isInteger(Number(stock)) || Number(stock) < 0) e.stock = 'Tồn kho phải là số nguyên không âm';
        setErrors(e);
        return Object.keys(e).length === 0;
    };

    const save = async (asDraft) => {
        setFormError('');
        if (!validate()) {
            setFormError(VALIDATION_MSG);
            window.scrollTo({ top: 0, behavior: 'smooth' });
            return;
        }
        setSaving(asDraft ? 'draft' : 'save');
        try {
            const nextStatus = asDraft ? 'INACTIVE' : status;
            const specObj = {};
            specs.forEach((s) => { if (s.key.trim()) specObj[s.key.trim()] = s.value.trim(); });
            const payload = {
                name: name.trim(),
                sku: sku.trim(),
                description: description === '<br>' ? '' : description,
                categoryId,
                brandId,
                price,
                oldPrice,
                specs: specObj,
                keepImageUrls: images.filter((i) => !i.file).map((i) => i.url),
                files: images.filter((i) => i.file).map((i) => i.file),
            };
            const newStock = Number(stock);

            if (editing) {
                await updateProduct(id, payload);
                const before = Number(initial?.stock ?? 0);
                if (newStock !== before) await adjustProductStock(id, newStock - before);
                if (nextStatus !== initial?.status) await setProductStatus(id, nextStatus);
            } else {
                const created = await createProduct(payload);
                const newId = created?.productId ?? created?.id;
                if (newId && newStock > 0) await adjustProductStock(newId, newStock);
                if (newId && nextStatus === 'INACTIVE') await setProductStatus(newId, 'INACTIVE');
            }
            navigate('/admin/products');
        } catch (e) {
            setFormError(errMsg(e));
            window.scrollTo({ top: 0, behavior: 'smooth' });
        } finally {
            setSaving('');
        }
    };

    const title = editing ? 'Sửa sản phẩm' : 'Thêm sản phẩm';
    const busy = Boolean(saving);

    if (loading) {
        return (
            <div className="space-y-6">
                <div className="h-10 w-64 animate-pulse rounded bg-gray-100" />
                <div className="h-96 animate-pulse rounded-2xl bg-gray-100" />
            </div>
        );
    }
    if (loadError) {
        return (
            <div className="rounded-2xl border border-gray-200 bg-white py-16 text-center">
                <p className="text-gray-700">Không tải được sản phẩm: {loadError}</p>
                <Link to="/admin/products" className="mt-4 inline-flex h-10 items-center rounded-lg bg-green-600 px-5 text-sm font-medium text-white hover:bg-green-700">
                    Quay lại danh sách
                </Link>
            </div>
        );
    }

    return (
        <div>
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-base">
                <Link to="/admin/products" className="text-gray-500 hover:text-green-700">Sản phẩm</Link>
                <ChevronRight size={15} className="text-gray-400" />
                <span className="font-medium text-gray-900">{title}</span>
            </nav>
            <h1 className="mt-2 text-3xl font-bold text-gray-900">{title}</h1>

            {formError && (
                <div role="alert" className="mt-5 flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-base text-red-700">
                    <AlertCircle size={22} strokeWidth={1.5} className="shrink-0" />
                    <span>{formError}</span>
                </div>
            )}

            <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
                {/* ===== Cột trái ===== */}
                <div className="space-y-6">
                    <Card title="Thông tin cơ bản">
                        <Field label="Tên sản phẩm" required error={errors.name}>
                            <input value={name} onChange={(e) => { setName(e.target.value); clearErr('name'); }} className={`${inputCls} h-12 ${errors.name ? '!border-red-500' : ''}`} placeholder="Ví dụ: ASUS ROG Strix G16 (G614)" />
                        </Field>
                        <Field label="SKU" hint="Mã duy nhất, dùng để quản lý kho">
                            <input value={sku} onChange={(e) => setSku(e.target.value)} className={`${inputCls} h-12 font-mono text-sm`} placeholder="Mã quản lý kho" />
                        </Field>
                        <Field label="Mô tả">
                            <RichTextEditor value={description} onChange={setDescription} />
                        </Field>
                    </Card>

                    <Card title="Thông số kỹ thuật">
                        <div className="space-y-3">
                            {specs.map((s) => (
                                <div key={s.id} className="flex items-center gap-3">
                                    <input value={s.key} onChange={(e) => setSpec(s.id, 'key', e.target.value)} placeholder="Ví dụ: CPU" aria-label="Tên thông số" className={`${inputCls} h-12 w-[34%] shrink-0`} />
                                    <input value={s.value} onChange={(e) => setSpec(s.id, 'value', e.target.value)} placeholder="Ví dụ: Intel Core i7" aria-label="Giá trị" className={`${inputCls} h-12 min-w-0 flex-1`} />
                                    <button type="button" aria-label="Xóa dòng" title="Xóa dòng" onClick={() => removeSpec(s.id)} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-gray-400 hover:bg-red-50 hover:text-red-600">
                                        <Trash2 size={18} strokeWidth={1.5} />
                                    </button>
                                </div>
                            ))}
                        </div>
                        <button type="button" onClick={() => setSpecs((r) => [...r, { id: uid(), key: '', value: '' }])} className="inline-flex h-11 items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 text-sm font-medium text-gray-900 hover:bg-gray-50">
                            <Plus size={16} /> Thêm dòng
                        </button>
                    </Card>

                    <Card title="Hình ảnh" id="images">
                        <div
                            role="button"
                            tabIndex={0}
                            onClick={() => fileRef.current?.click()}
                            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileRef.current?.click(); } }}
                            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                            onDragLeave={() => setDragOver(false)}
                            onDrop={(e) => { e.preventDefault(); setDragOver(false); addFiles(e.dataTransfer.files); }}
                            className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-12 text-center transition-colors ${dragOver ? 'border-green-600 bg-green-50' : 'border-gray-300 bg-gray-50 hover:border-green-500'}`}
                        >
                            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-green-50 text-green-600"><Upload size={24} strokeWidth={1.5} /></span>
                            <p className="mt-4 text-base text-gray-900">Kéo thả ảnh vào đây hoặc <span className="font-medium text-green-600">chọn tệp</span></p>
                            <p className="mt-1 text-sm text-gray-500">PNG, JPG, WEBP · tối đa 5MB mỗi ảnh</p>
                        </div>
                        <input ref={fileRef} type="file" multiple accept={IMG_TYPES.join(',')} className="hidden" onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }} />
                        {imgError && <p role="alert" className="text-sm text-red-600">{imgError}</p>}

                        {images.length > 0 && (
                            <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 xl:grid-cols-6">
                                {images.map((im, i) => (
                                    <li key={im.key} className={`group relative aspect-square overflow-hidden rounded-xl bg-gray-50 ${i === 0 ? 'border-2 border-green-600' : 'border border-gray-200'}`}>
                                        <button type="button" onClick={() => makePrimary(im.key)} title={i === 0 ? 'Ảnh đại diện' : 'Đặt làm ảnh đại diện'} className="h-full w-full">
                                            <img src={im.url} alt={`Ảnh ${i + 1}`} className="h-full w-full object-contain p-2" />
                                        </button>
                                        {i === 0 && <span className="absolute inset-x-2 bottom-2 rounded-md bg-green-600 py-1 text-center text-xs font-medium text-white">Ảnh đại diện</span>}
                                        <button type="button" aria-label="Xóa ảnh" onClick={() => removeImage(im.key)} className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-white/90 text-gray-600 opacity-0 shadow transition-opacity hover:text-red-600 focus:opacity-100 group-hover:opacity-100">
                                            <X size={14} />
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </Card>
                </div>

                {/* ===== Cột phải ===== */}
                <div className="space-y-6">
                    <Card title="Phân loại">
                        <Field label="Danh mục" required error={errors.categoryId}>
                            <SelectBox value={categoryId} onChange={(v) => { setCategoryId(v); clearErr('categoryId'); }} placeholder="Chọn danh mục" invalid={Boolean(errors.categoryId)} options={categories.map((c) => ({ value: String(c.id), label: c.name }))} />
                        </Field>
                        <Field label="Thương hiệu" required error={errors.brandId}>
                            <SelectBox value={brandId} onChange={(v) => { setBrandId(v); clearErr('brandId'); }} placeholder="Chọn thương hiệu" invalid={Boolean(errors.brandId)} options={brands.map((b) => ({ value: String(b.id), label: b.name }))} />
                        </Field>
                    </Card>

                    <Card title="Giá & kho">
                        <Field label="Giá bán (đ)" required error={errors.price}>
                            <MoneyInput value={price} onChange={(v) => { setPrice(v); clearErr('price'); }} allowNegative invalid={Boolean(errors.price)} placeholder="0" />
                        </Field>
                        <Field label="Giá gốc / giá so sánh (đ)" hint="Hiển thị gạch ngang nếu cao hơn giá bán">
                            <MoneyInput value={oldPrice} onChange={setOldPrice} placeholder="0" />
                        </Field>
                        <Field label="Tồn kho" required error={errors.stock}>
                            <input type="number" min={0} placeholder="0" value={stock} onChange={(e) => { setStock(e.target.value); clearErr('stock'); }} className={`${inputCls} h-12 ${errors.stock ? '!border-red-500' : ''}`} />
                        </Field>
                    </Card>

                    <Card title="Trạng thái">
                        <div className="space-y-3">
                            {[['ACTIVE', 'Đang bán'], ['INACTIVE', 'Ngừng bán']].map(([v, label]) => (
                                <label key={v} className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-4 text-base text-gray-900 transition-colors ${status === v ? 'border-green-600 bg-green-50' : 'border-gray-200 bg-white hover:bg-gray-50'}`}>
                                    <input type="radio" name="product-status" value={v} checked={status === v} onChange={() => setStatus(v)} className="h-5 w-5 accent-green-600" />
                                    {label}
                                </label>
                            ))}
                        </div>
                    </Card>
                </div>
            </div>

            {/* Thanh hành động cố định phía dưới */}
            <div className="sticky bottom-0 z-10 -mx-6 mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-gray-200 bg-white px-6 py-4">
        <span className="text-sm text-gray-600">
          {editing ? ((initial?.updatedAt ?? initial?.createdAt) ? `Chỉnh sửa lần cuối ${fmtDateTime(initial.updatedAt ?? initial.createdAt)}` : '') : 'Chưa lưu'}
        </span>
                <div className="flex items-center gap-3">
                    <Link to="/admin/products" className="px-3 text-sm font-medium text-green-700 hover:underline">Hủy</Link>
                    <button type="button" disabled={busy} onClick={() => save(true)} className="inline-flex h-11 items-center gap-2 rounded-lg border border-gray-300 bg-white px-5 text-sm font-medium text-gray-900 hover:bg-gray-50 disabled:opacity-60">
                        {saving === 'draft' && <Loader2 size={16} className="animate-spin" />} Lưu nháp
                    </button>
                    <button type="button" disabled={busy} onClick={() => save(false)} className="inline-flex h-11 items-center gap-2 rounded-lg bg-green-600 px-5 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-60">
                        {saving === 'save' && <Loader2 size={16} className="animate-spin" />} Lưu sản phẩm
                    </button>
                </div>
            </div>
        </div>
    );
}