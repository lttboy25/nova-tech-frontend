import api from './api'; // <-- đổi đúng tên file axios instance của bạn

/* ------------------------------------------------------------------
   API quản trị sản phẩm (MANAGER).
   !!! Các đường dẫn / tên tham số dưới đây là GIẢ ĐỊNH theo cách đặt tên của BrandController
   (page 0-based, status, sortBy, direction, PATCH /{id}/activate ...). Đối chiếu với ProductController
   của BE rồi sửa tại file này, trang AdminProductsPage không cần đổi.

   normalize() đưa 1 sản phẩm về dạng:
   { id, name, sku, category, brand, price, stock, status: 'ACTIVE'|'INACTIVE', image, createdAt }
------------------------------------------------------------------- */
const unwrap = (res) => res.data?.data ?? res.data;

const first = (o, ...keys) => {
    for (const k of keys) if (o?.[k] != null && o[k] !== '') return o[k];
    return undefined;
};
const nameOf = (v) => (typeof v === 'string' ? v : v?.categoryName ?? v?.brandName ?? v?.name ?? '');

function normalize(raw) {
    const st = first(raw, 'productStatus', 'status', 'active', 'isActive');
    const img = first(raw, 'thumbnail', 'image', 'imageUrl', 'mainImage') ?? raw.images?.[0]?.url ?? raw.images?.[0];
    return {
        ...raw,
        id: first(raw, 'productId', 'id'),
        name: first(raw, 'productName', 'name') ?? '',
        sku: first(raw, 'sku', 'productCode', 'code') ?? '',
        category: first(raw, 'categoryName') ?? nameOf(raw.category),
        brand: first(raw, 'brandName') ?? nameOf(raw.brand),
        price: Number(first(raw, 'price', 'sellingPrice', 'salePrice') ?? 0),
        stock: first(raw, 'stockQuantity', 'stock', 'quantity', 'inventory') ?? null,
        status: /^(inactive|stopped|disabled|discontinued|false)$/i.test(String(st ?? 'ACTIVE')) ? 'INACTIVE' : 'ACTIVE',
        image: typeof img === 'string' ? img : '',
        createdAt: first(raw, 'createdAt', 'createdDate'),
    };
}

const SORTS = {
    newest: { sortBy: 'createdAt', direction: 'desc' },
    'price-asc': { sortBy: 'price', direction: 'asc' },
    'price-desc': { sortBy: 'price', direction: 'desc' },
};

/** filters: { keyword, categoryId, brandId, minPrice, maxPrice, status: ''|'ACTIVE'|'INACTIVE', inStock: undefined|false, sort, page (1-based), size } */
export async function listAdminProducts({ page = 1, size = 10, sort = 'newest', inStock, ...rest } = {}) {
    const params = { ...rest, ...(SORTS[sort] ?? SORTS.newest), page: page - 1, size };
    if (inStock === false) params.inStock = false; // GIẢ ĐỊNH tên tham số lọc "hết hàng"
    Object.keys(params).forEach((k) => (params[k] === '' || params[k] == null) && delete params[k]);

    const d = unwrap(await api.get('/products', { params }));
    const arr = Array.isArray(d) ? d : d?.content ?? d?.items ?? [];
    // TẠM THỜI: xem dữ liệu thật BE trả về (F12 > Console). Xóa dòng này khi đã khớp.
    if (page === 1 && arr[0]) console.log('[products] raw[0] =', arr[0]);
    return {
        items: arr.map(normalize),
        total: d?.totalElements ?? arr.length,
        totalPages: d?.totalPages ?? 1,
    };
}

/** Số sản phẩm theo từng tab: tất cả / đang bán / ngừng bán / hết hàng */
export async function getStatusCounts() {
    const count = (f) => listAdminProducts({ ...f, size: 1 }).then((r) => r.total).catch(() => null);
    const [all, selling, stopped, out] = await Promise.all([
        count({}),
        count({ status: 'ACTIVE' }),
        count({ status: 'INACTIVE' }),
        count({ inStock: false }),
    ]);
    return { all, selling, stopped, out };
}

// GIẢ ĐỊNH các endpoint dưới đây
export const setProductStatus = async (id, status) =>
    unwrap(await api.patch(`/products/${id}/${status === 'ACTIVE' ? 'activate' : 'deactivate'}`));
// BE: PATCH /products/{id}/stock  body StockAdjustmentRequest { type: StockAjustmentType, quantity >= 1 }
// quantity là LƯỢNG THAY ĐỔI (BE tự cộng/trừ), không phải tồn mới.
// Enum StockAjustmentType của BE: IMPORT (nhập kho) và SALE (xuất bán).
export const STOCK_TYPE = { ADD: 'IMPORT', REMOVE: 'SALE' };

/** delta > 0: nhập thêm, delta < 0: xuất bớt */
export const adjustProductStock = async (id, delta) =>
    unwrap(
        await api.patch(`/products/${id}/stock`, {
            type: delta > 0 ? STOCK_TYPE.ADD : STOCK_TYPE.REMOVE,
            quantity: Math.abs(delta),
        })
    );
export const deleteProduct = async (id) => api.delete(`/products/${id}`);

/* ------------------------------------------------------------------
   Chi tiết / tạo / sửa sản phẩm (trang AdminProductFormPage)
   !!! GIẢ ĐỊNH theo cách BrandController làm: multipart gồm
       phần "product" (chuỗi JSON) + các phần file "images".
   Tên field trong JSON (productName, originalPrice, specifications, keepImageUrls...) cũng là đoán
   -> sửa tại toProductPayload() cho khớp ProductRequest của BE.
------------------------------------------------------------------- */
const multipart = { headers: { 'Content-Type': 'multipart/form-data' } };

function toSpecRows(raw) {
    const v = raw.specifications ?? raw.specs ?? raw.attributes ?? raw.technicalSpecs;
    if (!v) return [];
    if (Array.isArray(v)) {
        return v.map((x) => ({ key: String(x.key ?? x.name ?? x.specName ?? ''), value: String(x.value ?? x.specValue ?? '') }));
    }
    if (typeof v === 'object') return Object.entries(v).map(([key, value]) => ({ key, value: String(value) }));
    if (typeof v === 'string') {
        try { return toSpecRows({ specs: JSON.parse(v) }); } catch { return []; }
    }
    return [];
}

function normalizeDetail(raw) {
    const base = normalize(raw);
    const imgs = raw.images ?? raw.imageUrls ?? raw.productImages ?? [];
    let images = (Array.isArray(imgs) ? imgs : [])
        .map((i) => (typeof i === 'string' ? i : i?.url ?? i?.imageUrl ?? ''))
        .filter(Boolean);
    if (images.length === 0 && base.image) images = [base.image];
    return {
        ...base,
        description: first(raw, 'description') ?? '',
        oldPrice: first(raw, 'originalPrice', 'oldPrice', 'comparePrice') ?? null,
        categoryId: first(raw, 'categoryId') ?? raw.category?.categoryId ?? raw.category?.id ?? '',
        brandId: first(raw, 'brandId') ?? raw.brand?.brandId ?? raw.brand?.id ?? '',
        specs: toSpecRows(raw),
        images,
        updatedAt: first(raw, 'updatedAt'),
    };
}

export async function getAdminProduct(id) {
    const raw = unwrap(await api.get(`/products/${id}`));
    // TẠM THỜI: xem dữ liệu thật BE trả về (F12 > Console). Xóa dòng này khi đã khớp.
    console.log('[product] raw =', raw);
    return normalizeDetail(raw);
}

// f: { name, sku, description, categoryId, brandId, price, oldPrice, specs: {k: v}, keepImageUrls: [], files: [File] }
function toProductPayload(f) {
    return {
        productName: f.name,
        sku: f.sku || null,
        description: f.description || '',
        categoryId: f.categoryId,
        brandId: f.brandId,
        price: Number(f.price),
        originalPrice: f.oldPrice ? Number(f.oldPrice) : null,
        specifications: f.specs,
        keepImageUrls: f.keepImageUrls,
    };
}

function toProductForm(f) {
    const fd = new FormData();
    fd.append('product', new Blob([JSON.stringify(toProductPayload(f))], { type: 'application/json' }));
    (f.files ?? []).forEach((file) => fd.append('images', file));
    return fd;
}

export const createProduct = async (f) => unwrap(await api.post('/products', toProductForm(f), multipart));
export const updateProduct = async (id, f) => unwrap(await api.put(`/products/${id}`, toProductForm(f), multipart));