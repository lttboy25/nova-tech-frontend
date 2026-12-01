import { Layers, Plus, RefreshCw, Trash2 } from 'lucide-react';

/* ------------------------------------------------------------------
   Biến thể sản phẩm trong form Thêm / Sửa sản phẩm (Manager)
   - groups: nhóm thuộc tính  [{ id, name: 'Màu sắc', values: 'Đen, Trắng' }]
   - rows:   từng biến thể    [{ key, variantId, options, name, sku, price, stock, imageUrl, active }]
   Bấm "Tạo danh sách phiên bản" -> sinh mọi tổ hợp (Đen/16GB, Đen/32GB, ...), giữ nguyên dòng đã có.
------------------------------------------------------------------- */

const uid = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const fmt = (n) => new Intl.NumberFormat('vi-VN').format(Number(n) || 0);
const cell = 'h-10 w-full rounded-lg border border-gray-300 bg-white px-2.5 text-sm text-gray-900 focus:border-green-600 focus:outline-none focus:ring-2 focus:ring-green-500/25';

export const splitValues = (text) =>
    [...new Set(String(text ?? '').split(',').map((s) => s.trim()).filter(Boolean))];

const sameOptions = (a, b) => {
    const ka = Object.keys(a ?? {});
    const kb = Object.keys(b ?? {});
    return ka.length === kb.length && ka.every((k) => a[k] === b?.[k]);
};

export const nameFromOptions = (options) => Object.values(options ?? {}).join(' / ');

/** Dòng mới cho form */
export const newRow = (options = {}, price = '') => ({
    key: uid(), variantId: null, options, name: nameFromOptions(options), sku: '', price: String(price ?? ''), stock: '0', imageUrl: '', active: true,
});

/** Từ biến thể BE -> dòng form + nhóm thuộc tính */
export function fromServer(variants) {
    const rows = variants.map((v) => ({
        key: uid(), variantId: v.id, options: v.options ?? {}, name: v.name ?? '', sku: v.sku ?? '',
        price: String(v.price ?? ''), stock: String(v.stock ?? 0), imageUrl: v.image ?? '', active: v.active !== false,
    }));
    const groups = [];
    rows.forEach((r) => Object.entries(r.options).forEach(([k, val]) => {
        let g = groups.find((x) => x.name === k);
        if (!g) groups.push((g = { id: uid(), name: k, list: [] }));
        if (!g.list.includes(val)) g.list.push(val);
    }));
    return { rows, groups: groups.map((g) => ({ id: g.id, name: g.name, values: g.list.join(', ') })) };
}

/** Kiểm tra trước khi lưu; trả { [key]: 'lỗi' } */
export function validateRows(rows) {
    const errs = {};
    const seen = new Set();
    rows.forEach((r) => {
        const name = (r.name || nameFromOptions(r.options)).trim();
        if (!name) errs[r.key] = 'Nhập tên phiên bản';
        else if (seen.has(name.toLowerCase())) errs[r.key] = 'Tên phiên bản bị trùng';
        else if (!(Number(r.price) > 0)) errs[r.key] = 'Giá phải lớn hơn 0';
        else if (r.stock === '' || !Number.isInteger(Number(r.stock)) || Number(r.stock) < 0) errs[r.key] = 'Tồn kho phải là số nguyên ≥ 0';
        seen.add(name.toLowerCase());
    });
    return errs;
}

/** Dòng form -> VariantRequest của BE */
export const toPayload = (rows) => rows.map((r) => ({
    variantId: r.variantId || null,
    name: (r.name || nameFromOptions(r.options)).trim(),
    options: r.options,
    sku: r.sku.trim() || null,
    price: Number(r.price),
    stock: Number(r.stock),
    imageUrl: r.imageUrl || null,
    active: r.active,
}));

export default function VariantEditor({ groups, setGroups, rows, setRows, rowErrors = {}, images = [], basePrice, error }) {
    const setGroup = (id, field, v) => setGroups((gs) => gs.map((g) => (g.id === id ? { ...g, [field]: v } : g)));
    const setRow = (key, field, v) => setRows((rs) => rs.map((r) => {
        if (r.key !== key) return r;
        const next = { ...r, [field]: v };
        return next;
    }));

    const generate = () => {
        const valid = groups.map((g) => ({ name: g.name.trim(), values: splitValues(g.values) })).filter((g) => g.name && g.values.length);
        if (!valid.length) return;
        let combos = [{}];
        valid.forEach((g) => {
            combos = combos.flatMap((c) => g.values.map((val) => ({ ...c, [g.name]: val })));
        });
        setRows((prev) => combos.slice(0, 50).map((opt) => {
            const old = prev.find((r) => sameOptions(r.options, opt));
            return old ? { ...old, name: old.name || nameFromOptions(opt) } : newRow(opt, basePrice);
        }));
    };

    const total = rows.filter((r) => r.active).reduce((n, r) => n + (Number(r.stock) || 0), 0);
    const activePrices = rows.filter((r) => r.active && Number(r.price) > 0).map((r) => Number(r.price));

    return (
        <div className="space-y-5">
            {/* Nhóm thuộc tính */}
            <div className="space-y-3">
                <p className="text-sm font-medium text-gray-900">Thuộc tính</p>
                {groups.map((g, i) => (
                    <div key={g.id} className="flex items-center gap-3">
                        <input value={g.name} onChange={(e) => setGroup(g.id, 'name', e.target.value)} aria-label="Tên thuộc tính"
                            placeholder={i === 0 ? 'Ví dụ: Màu sắc' : 'Ví dụ: Dung lượng'} className={`${cell} h-11 basis-[32%]`} />
                        <input value={g.values} onChange={(e) => setGroup(g.id, 'values', e.target.value)} aria-label="Giá trị"
                            placeholder={i === 0 ? 'Đen, Trắng, Hồng (ngăn cách bằng dấu phẩy)' : '16GB, 32GB'} className={`${cell} h-11 flex-1`} />
                        <button type="button" aria-label="Xóa thuộc tính" onClick={() => setGroups((gs) => gs.filter((x) => x.id !== g.id))}
                            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-gray-200 text-gray-400 hover:border-red-200 hover:bg-red-50 hover:text-red-600">
                            <Trash2 size={18} strokeWidth={1.5} />
                        </button>
                    </div>
                ))}
                <div className="flex flex-wrap gap-2">
                    {groups.length < 3 && (
                        <button type="button" onClick={() => setGroups((gs) => [...gs, { id: uid(), name: '', values: '' }])}
                            className="inline-flex h-10 items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 text-sm font-medium text-gray-900 hover:bg-gray-50">
                            <Plus size={16} /> Thêm thuộc tính
                        </button>
                    )}
                    <button type="button" onClick={generate} disabled={!groups.some((g) => g.name.trim() && splitValues(g.values).length)}
                        className="inline-flex h-10 items-center gap-2 rounded-lg bg-green-600 px-4 text-sm font-medium text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50">
                        <RefreshCw size={16} /> Tạo danh sách phiên bản
                    </button>
                    <button type="button" onClick={() => setRows((rs) => [...rs, newRow({}, basePrice)])}
                        className="inline-flex h-10 items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 text-sm font-medium text-gray-900 hover:bg-gray-50">
                        <Layers size={16} /> Thêm phiên bản thủ công
                    </button>
                </div>
                <p className="text-xs text-gray-500">Tạo lại danh sách giữ nguyên giá / tồn kho của các phiên bản đã có; phiên bản không còn trong tổ hợp sẽ bị bỏ (đã có đơn hàng thì chỉ ngừng bán).</p>
            </div>

            {/* Bảng phiên bản */}
            {rows.length > 0 && (
                <div className="overflow-x-auto rounded-xl border border-gray-200">
                    <table className="w-full min-w-[680px] table-fixed text-sm">
                        <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                            <tr>
                                <th className="px-3 py-2.5 text-left font-medium">Phiên bản</th>
                                <th className="w-[104px] px-1.5 py-2.5 text-left font-medium">SKU</th>
                                <th className="w-[120px] px-1.5 py-2.5 text-left font-medium">Giá (đ)</th>
                                <th className="w-[76px] px-1.5 py-2.5 text-left font-medium">Kho</th>
                                <th className="w-[112px] px-1.5 py-2.5 text-left font-medium">Ảnh</th>
                                <th className="w-[52px] px-1 py-2.5 text-center font-medium">Bán</th>
                                <th className="w-[44px] px-1 py-2.5" />
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {rows.map((r) => (
                                <tr key={r.key} className={r.active ? '' : 'bg-gray-50 text-gray-400'}>
                                    <td className="px-3 py-2 align-top">
                                        <input value={r.name} onChange={(e) => setRow(r.key, 'name', e.target.value)} aria-label="Tên phiên bản"
                                            placeholder={nameFromOptions(r.options) || 'Ví dụ: Bản 16GB'} className={cell} />
                                        {rowErrors[r.key] && <p role="alert" className="mt-1 text-xs text-red-600">{rowErrors[r.key]}</p>}
                                    </td>
                                    <td className="px-1.5 py-2 align-top">
                                        <input value={r.sku} onChange={(e) => setRow(r.key, 'sku', e.target.value)} aria-label="SKU" className={`${cell} font-mono text-xs`} />
                                    </td>
                                    <td className="px-1.5 py-2 align-top">
                                        <input inputMode="numeric" aria-label="Giá"
                                            value={r.price ? fmt(r.price) : ''}
                                            onChange={(e) => setRow(r.key, 'price', e.target.value.replace(/\D/g, ''))} className={cell} />
                                    </td>
                                    <td className="px-1.5 py-2 align-top">
                                        <input type="number" min={0} aria-label="Tồn kho" value={r.stock} onChange={(e) => setRow(r.key, 'stock', e.target.value)} className={cell} />
                                    </td>
                                    <td className="px-1.5 py-2 align-top">
                                        <div className="flex items-center gap-1.5">
                                            {r.imageUrl
                                                ? <img src={r.imageUrl} alt="" className="size-8 shrink-0 rounded-md border border-gray-200 object-contain" />
                                                : <span className="size-8 shrink-0 rounded-md border border-dashed border-gray-300" />}
                                            <select value={r.imageUrl} onChange={(e) => setRow(r.key, 'imageUrl', e.target.value)} aria-label="Ảnh phiên bản"
                                                className="h-10 w-full min-w-0 rounded-lg border border-gray-300 bg-white px-0.5 text-xs">
                                                <option value="">Chung</option>
                                                {images.map((url, i) => <option key={url} value={url}>Ảnh {i + 1}</option>)}
                                                {r.imageUrl && !images.includes(r.imageUrl) && <option value={r.imageUrl}>Hiện tại</option>}
                                            </select>
                                        </div>
                                    </td>
                                    <td className="px-1 py-2 text-center align-top">
                                        <input type="checkbox" checked={r.active} onChange={(e) => setRow(r.key, 'active', e.target.checked)} aria-label="Đang bán"
                                            className="mt-2.5 h-5 w-5 accent-green-600" />
                                    </td>
                                    <td className="px-1.5 py-2 align-top">
                                        <button type="button" aria-label="Xóa phiên bản" onClick={() => setRows((rs) => rs.filter((x) => x.key !== r.key))}
                                            className="flex h-10 w-10 items-center justify-center rounded-lg text-gray-400 hover:bg-red-50 hover:text-red-600">
                                            <Trash2 size={16} />
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {rows.length === 0 && (
                <p className="rounded-xl border border-dashed border-gray-300 px-4 py-6 text-center text-sm text-gray-500">
                    Chưa có phiên bản. Nhập thuộc tính rồi bấm <b>Tạo danh sách phiên bản</b>, hoặc thêm thủ công.
                </p>
            )}
            {error && <p role="alert" className="text-sm text-red-600">{error}</p>}

            {rows.length > 0 && (
                <p className="text-sm text-gray-600">
                    {rows.filter((r) => r.active).length} phiên bản đang bán · tổng tồn kho <b>{fmt(total)}</b>
                    {activePrices.length > 0 && <> · giá từ <b>{fmt(Math.min(...activePrices))}đ</b></>}
                    <span className="block text-xs text-gray-500">Ảnh phiên bản chọn từ ảnh đã lưu của sản phẩm (tải ảnh lên và lưu sản phẩm trước).</span>
                </p>
            )}
        </div>
    );
}
