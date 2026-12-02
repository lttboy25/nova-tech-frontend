import api from './axiosClient';

/* ------------------------------------------------------------------
   API quản trị sản phẩm (MANAGER).
   Đã đối chiếu với ProductController: GET /products (page 0-based, status, outOfStock, sortBy, sortDir, includeDeleted),
   DELETE /products/{id} (xóa mềm / ngừng bán), PATCH /{id}/restore, PATCH /{id}/stock, GET /{id}.

   normalize() đưa 1 sản phẩm về dạng:
   { id, name, sku, category, brand, price, stock, status: 'ACTIVE'|'INACTIVE', image, createdAt }
------------------------------------------------------------------- */
const unwrap = (res) => res.data?.data ?? res.data;

// Các trường BE đã bổ sung (xem backend/BACKEND_CAN_SUA.md): sku, originalPrice, specifications.
// Nếu CHƯA cập nhật BE thì đặt lại false để form báo "chưa lưu được" và không gửi các trường này.
export const FIELD_SUPPORT = { sku: true, oldPrice: true, specs: true };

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

// BE: sortBy + sortDir (không phải direction)
const SORTS = {
    newest: { sortBy: 'createdAt', sortDir: 'desc' },
    'price-asc': { sortBy: 'price', sortDir: 'asc' },
    'price-desc': { sortBy: 'price', sortDir: 'desc' },
};

/** filters: { keyword, categoryId, brandId, minPrice, maxPrice, status: ''|'ACTIVE'|'INACTIVE', inStock: undefined|false, sort, page (1-based), size } */
export async function listAdminProducts({ page = 1, size = 10, sort = 'newest', inStock, ...rest } = {}) {
    const params = { ...rest, ...(SORTS[sort] ?? SORTS.newest), page: page - 1, size };
    if (inStock === false) params.outOfStock = true; // BE: outOfStock=true
    params.includeDeleted = true; // trang quản trị cần thấy cả sản phẩm đã ngừng bán / xóa mềm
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

// BE: ngừng bán = DELETE /products/{id} (xóa mềm), bán lại = PATCH /products/{id}/restore
export const setProductStatus = async (id, status) =>
    status === 'ACTIVE'
        ? unwrap(await api.patch(`/products/${id}/restore`))
        : unwrap(await api.delete(`/products/${id}`));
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
    const isPrimary = (i) => Boolean(i?.isPrimary ?? i?.primary ?? i?.thumbnail);
    let images = (Array.isArray(imgs) ? imgs : [])
        .map((i) =>
            typeof i === 'string'
                ? { id: null, url: i, primary: false }
                : { id: i?.imageId ?? i?.id ?? null, url: i?.imageUrl ?? i?.url ?? '', primary: isPrimary(i) }
        )
        .filter((i) => i.url)
        .sort((a, b) => Number(b.primary) - Number(a.primary)); // ảnh đại diện lên đầu
    if (images.length === 0 && base.image) images = [{ id: null, url: base.image, primary: true }];
    return {
        ...base,
        description: first(raw, 'description') ?? '',
        oldPrice: first(raw, 'originalPrice', 'oldPrice', 'comparePrice') ?? null,
        categoryId: first(raw, 'categoryId') ?? raw.category?.categoryId ?? raw.category?.id ?? '',
        brandId: first(raw, 'brandId') ?? raw.brand?.brandId ?? raw.brand?.id ?? '',
        specs: toSpecRows(raw),
        images,
        // Biến thể (màu, dung lượng...) – kể cả biến thể đã ngừng bán (Manager xem được)
        variants: (Array.isArray(raw.variants) ? raw.variants : []).map((v) => ({
            id: v.variantId ?? v.id, name: v.name ?? '', options: v.options ?? {}, sku: v.sku ?? '',
            price: Number(v.price) || 0, stock: Number(v.stock ?? 0), image: v.imageUrl ?? null, active: v.active !== false,
        })),
        updatedAt: first(raw, 'updatedAt'),
    };
}

export async function getAdminProduct(id) {
    const raw = unwrap(await api.get(`/products/${id}`));
    // TẠM THỜI: xem dữ liệu thật BE trả về (F12 > Console). Xóa dòng này khi đã khớp.
    console.log('[product] raw =', raw);
    return normalizeDetail(raw);
}

// Khớp ProductRequest của BE: { name, description, price, stock, brandId, categoryId, sku, originalPrice, specifications }
// f: { name, sku, description, price, oldPrice, stock, brandId, categoryId, specs: {k: v}, files }
function toProductPayload(f) {
    const body = {
        name: f.name,
        description: f.description || '',
        price: Number(f.price),
        stock: Number(f.stock),
        brandId: f.brandId,
        categoryId: f.categoryId,
    };
    if (FIELD_SUPPORT.sku) body.sku = f.sku || null;
    if (FIELD_SUPPORT.oldPrice) body.originalPrice = f.oldPrice ? Number(f.oldPrice) : null;
    if (FIELD_SUPPORT.specs) body.specifications = f.specs ?? {};
    // undefined = không đụng biến thể; [] = bỏ hết biến thể
    if (f.variants !== undefined) body.variants = f.variants;
    return body;
}

// Log BE cho thấy POST /products nhận JSON (@RequestBody), KHÔNG nhận multipart -> gửi JSON.
export const createProduct = async (f) => {
    const body = toProductPayload(f);
    console.log('[products] POST body =', body); // TẠM THỜI để đối chiếu với ProductRequest
    return unwrap(await api.post('/products', body));
};
export const updateProduct = async (id, f) => {
    const body = toProductPayload(f);
    console.log('[products] PUT body =', body); // TẠM THỜI
    return unwrap(await api.put(`/products/${id}`, body));
};

// Tải ảnh lên (multipart, phần "images"); trả về danh sách ảnh MỚI: [{ imageId, imageUrl, isPrimary }]
// BE: ProductImageController (backend/BACKEND_CAN_SUA.md). Chưa triển khai BE thì đặt false.
export const IMAGE_UPLOAD_ENABLED = true;

export const uploadProductImages = async (id, files) => {
    const fd = new FormData();
    files.forEach((file) => fd.append('images', file));
    return unwrap(await api.post(`/products/${id}/images`, fd, multipart));
};

export const deleteProductImage = async (productId, imageId) => api.delete(`/products/${productId}/images/${imageId}`);
export const setPrimaryProductImage = async (productId, imageId) =>
    unwrap(await api.patch(`/products/${productId}/images/${imageId}/primary`));