import { localize } from '../utils/apiError';
import { CART_EVENT } from './cartService';

// AI vừa thêm vào giỏ -> báo Header (và các nơi nghe CART_EVENT) tải lại giỏ
const notifyCart = (items) => {
  if (items.length) window.dispatchEvent(new CustomEvent(CART_EVENT));
  return items;
};

/**
 * API sản phẩm cho trang Danh sách + Chi tiết.
 * Mọi giả định về backend nằm ở file này (tên query param, tên field).
 * Nếu dự án đã có axios instance trong service/, thay hàm `request` bên dưới bằng instance đó.
 */
const BASE = import.meta.env.VITE_API_BASE ?? '/api';

function authHeaders() {
  // Token do utils/token.js lưu: localStorage (ghi nhớ) hoặc sessionStorage
  const keys = ['nt_access_token', 'accessToken', 'token', 'access_token', 'jwt'];
  const t = keys.map((k) => localStorage.getItem(k) || sessionStorage.getItem(k)).find(Boolean);
  return t ? { Authorization: `Bearer ${t}` } : {};
}

async function request(path, { params, auth = false, ...opts } = {})  {
  const qs = params
    ? '?' + new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '')).toString()
    : '';
  const res = await fetch(BASE + path + qs, {
    ...opts,
    headers: { 'Content-Type': 'application/json', ...(auth ? authHeaders() : {}), ...opts.headers },
  });
  let body = null;
  try { body = await res.json(); } catch { /* không có body */ }
  if (!res.ok) {
    const err = new Error(localize(body?.status ?? null, res.status, body?.message));
    err.status = res.status;
    throw err;
  }
  return body;
}

const unwrap = (b) => (b && typeof b === 'object' && 'data' in b ? b.data : b);

/**
 * Trợ lý AI ở trang chủ: POST /ai/consult { message, conversationId } -> { answer, productIds, cartAdded }.
 * cartAdded: các món AI vừa thêm vào giỏ [{ productId, name, variantId, variantName, quantity }].
 * Cần đăng nhập (gửi kèm token). Đặt ở đây để trang chủ không phụ thuộc service/api.js.
 */
export async function consultAi(message, conversationId) {
  const data = unwrap(await request('/ai/consult', {
    method: 'POST',
    auth: true,
    body: JSON.stringify({ message, conversationId }),
  }));
  return {
    answer: data?.answer ?? '',
    productIds: data?.productIds ?? [],
    cartAdded: notifyCart(data?.cartAdded ?? []),
  };
}
/**
 * Lịch sử chat AI để hiện lại sau khi tải lại trang: GET /ai/conversations/{conversationId}
 * -> [{ role: 'user' | 'ai', text, productIds }]. Chỉ trả hội thoại của chính người đang đăng nhập.
 */
export async function getAiHistory(conversationId) {
  const data = unwrap(await request(`/ai/conversations/${encodeURIComponent(conversationId)}`, { auth: true }));
  return Array.isArray(data) ? data : [];
}
const toList = (d) => (Array.isArray(d) ? d : d?.content ?? []);

export const SORTS = [
  { value: 'newest', label: 'Mới nhất', sortBy: 'createdAt', sortDir: 'desc' },
  { value: 'price-asc', label: 'Giá thấp đến cao', sortBy: 'price', sortDir: 'asc' },
  { value: 'price-desc', label: 'Giá cao đến thấp', sortBy: 'price', sortDir: 'desc' },
  { value: 'name-asc', label: 'Tên A đến Z', sortBy: 'name', sortDir: 'asc' },
];

// ---- Chuẩn hóa dữ liệu: sửa tên field ở đây nếu backend khác ----
export function normalizeProduct(p) {
  const imgOf = (i) => (typeof i === 'string' ? i : i?.imageUrl ?? i?.url ?? null);
  const rawImages = p.images ?? p.productImages ?? [];
  // Danh sách (GET /products) có primaryImageUrl; chi tiết (GET /products/{id}) chỉ có images[] kèm isPrimary
  // -> lấy ảnh isPrimary, không có thì lấy ảnh đầu tiên (dùng cho khối "Được xem nhiều nhất", gợi ý AI…)
  const primary = p.primaryImageUrl ?? p.imageUrl
    ?? imgOf(rawImages.find((i) => i && typeof i === 'object' && (i.isPrimary ?? i.primary)))
    ?? imgOf(rawImages[0]) ?? null;
  let images = rawImages.map(imgOf).filter(Boolean);
  if (primary) images = [primary, ...images.filter((u) => u !== primary)];

  const rawSpecs = p.specifications ?? p.specs ?? p.attributes ?? [];
  const specs = Array.isArray(rawSpecs)
    ? rawSpecs.map((s) => ({ name: s.name ?? s.attributeName ?? s.specName, value: s.value ?? s.attributeValue ?? s.specValue })).filter((s) => s.name)
    : Object.entries(rawSpecs).map(([name, value]) => ({ name, value: String(value) }));

  const stock = Number(p.stock ?? 0);
  const variants = normalizeVariants(p.variants);
  // hasVariants: true/false khi BE cho biết; null = chưa biết (vài API danh sách không trả cờ này)
  const hasVariants = variants.length ? variants.some((v) => v.active) : (typeof p.hasVariants === 'boolean' ? p.hasVariants : (Array.isArray(p.variants) ? false : null));
  return {
    id: p.productId ?? p.id,
    name: p.name ?? p.productName ?? 'Sản phẩm',
    sku: p.sku ?? p.productCode ?? null,
    brand: p.brandName ?? p.brand?.brandName ?? p.brand?.name ?? '',
    brandId: p.brandId ?? p.brand?.brandId ?? null,
    category: p.categoryName ?? p.category?.categoryName ?? p.category?.name ?? '',
    categoryId: p.categoryId ?? p.category?.categoryId ?? null,
    price: Number(p.price),
    oldPrice: Number(p.oldPrice ?? p.originalPrice) || null,
    stock,
    outOfStock: p.outOfStockNow ?? stock <= 0,
    image: primary,
    images: images.length ? images : primary ? [primary] : [],
    createdAt: p.createdAt ?? null,
    description: p.description ?? '',
    specs,
    rating: p.rating ?? p.averageRating ?? null,
    reviewCount: p.reviewCount ?? 0,
    hasVariants,
    variants,
    optionGroups: buildOptionGroups(variants.filter((v) => v.active)),
  };
}

/** Biến thể từ GET /products/{id}: [{ variantId, name, options, sku, price, stock, imageUrl, active }] */
export function normalizeVariants(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.map((v) => {
    const stock = Number(v.stock ?? 0);
    const options = v.options && typeof v.options === 'object' ? v.options : {};
    return {
      id: v.variantId ?? v.id,
      name: v.name ?? Object.values(options).join(' / '),
      options,
      sku: v.sku ?? null,
      price: Number(v.price) || 0,
      stock,
      outOfStock: v.outOfStock ?? stock <= 0,
      image: v.imageUrl ?? null,
      active: v.active !== false,
    };
  });
}

/**
 * Nhóm thuộc tính để khách chọn: [{ name: 'Màu sắc', values: ['Đen', 'Trắng'] }, ...]
 * Biến thể không khai báo thuộc tính -> 1 nhóm "Phiên bản" gồm tên các biến thể.
 */
export function buildOptionGroups(variants) {
  if (!variants.length) return [];
  if (variants.some((v) => !Object.keys(v.options).length)) {
    return [{ name: 'Phiên bản', values: variants.map((v) => v.name), byName: true }];
  }
  const groups = [];
  variants.forEach((v) => Object.entries(v.options).forEach(([k, val]) => {
    let g = groups.find((x) => x.name === k);
    if (!g) groups.push((g = { name: k, values: [] }));
    if (!g.values.includes(val)) g.values.push(val);
  }));
  return groups;
}

/**
 * GET /products  (có phân trang, trang bắt đầu từ 0)
 * ASSUMPTION: tên query param = keyword, categoryId, brandId, minPrice, maxPrice,
 *             outOfStock, page, size, sortBy, sortDir  (khớp tham số của ProductService.getProducts)
 */
export async function listProducts({ keyword, categoryId, brandId, minPrice, maxPrice, stock, sort = 'newest', page = 1, size = 12 } = {}) {
  const s = SORTS.find((x) => x.value === sort) ?? SORTS[0];
  const d = unwrap(await request('/products', {
    params: {
      keyword, categoryId, brandId, minPrice, maxPrice,
      outOfStock: stock === 'in' ? false : stock === 'out' ? true : undefined,
      page: page - 1, size, sortBy: s.sortBy, sortDir: s.sortDir,
    },
  }));
  const items = toList(d).map(normalizeProduct);
  return { items, total: d?.totalElements ?? items.length, totalPages: d?.totalPages ?? 1 };
}

/** ASSUMPTION: GET /products/{id} */
export async function getProduct(id) {
  return normalizeProduct(unwrap(await request(`/products/${id}`)));
}

/** GET /brands (BE yêu cầu JWT) -> Page { content: [{ brandId, brandName, logo, brandStatus }] } */
export async function getBrands() {
  const d = unwrap(await request('/brands', { auth: true, params: { size: 100 } }));
  return toList(d).map((b) => ({
    id: b.brandId ?? b.id, name: b.brandName ?? b.name, count: b.productCount ?? null,
    logo: b.logo ?? null, status: b.brandStatus ?? b.status ?? null,
  }));
}

/**
 * GET /tracking/top-products?days=&limit= -> [{ productId, name, price }] (sản phẩm được xem nhiều nhất).
 * Trả về sản phẩm đầy đủ (ảnh, tồn kho...) bằng cách lấy chi tiết từng sản phẩm; bỏ sản phẩm không còn bán.
 */
/**
 * Sản phẩm bán chạy nhất (theo đơn hàng chưa hủy): GET /products/best-sellers?days&limit&categoryId
 * BE trả [{ ...ProductSummaryResponse, soldQuantity }] -> chuẩn hóa như sản phẩm thường + `sold`.
 */
export async function getBestSellers({ days = 90, limit = 8, categoryId } = {}) {
  const params = { days, limit };
  if (categoryId) params.categoryId = categoryId;
  const list = unwrap(await request('/products/best-sellers', { params })) ?? [];
  return list.map((p) => ({ ...normalizeProduct(p), sold: Number(p.soldQuantity) || 0 }));
}

/**
 * Sản phẩm được quan tâm nhất (user tracking): GET /tracking/top-products?days&limit&categoryId
 * BE trả [{ productId, name, price, views, interested, score }], đã xếp theo điểm quan tâm
 * (mỗi khách xem = 1, thêm giỏ = 3, mua = 5). Mỗi sản phẩm được gắn thêm:
 * views (số người xem), interested (số người có tương tác), score (điểm; 0 = sản phẩm bù khi thiếu dữ liệu).
 */
export async function getTopProducts({ days = 30, limit = 8, categoryId } = {}) {
  const params = { days, limit };
  if (categoryId) params.categoryId = categoryId;
  const list = unwrap(await request('/tracking/top-products', { params })) ?? [];
  const items = await Promise.all(
    list.map((t) => getProduct(t.productId)
      .then((p) => p && { ...p, views: Number(t.views) || 0, interested: Number(t.interested) || 0, score: Number(t.score) || 0 })
      .catch(() => null)),
  );
  return items.filter((p) => p && p.status !== 'INACTIVE' && !p.outOfStock);
}

/**
 * Tìm 1 thương hiệu theo id (BE không có GET /brands/{id}) — duyệt danh sách công khai /brands.
 * Trả null nếu không có thương hiệu này.
 */
export async function getBrandById(id) {
  for (let page = 0; page < 20; page++) {
    const d = unwrap(await request('/brands', { params: { size: 100, page } }));
    const list = toList(d);
    const b = list.find((x) => String(x.brandId ?? x.id) === String(id));
    if (b) {
      return {
        id: b.brandId ?? b.id, name: b.brandName ?? b.name, description: b.description ?? '',
        logo: b.logo ?? null, status: b.brandStatus ?? b.status ?? null,
      };
    }
    const totalPages = d?.totalPages ?? 1;
    if (list.length === 0 || page + 1 >= totalPages) return null;
  }
  return null;
}

/** ASSUMPTION: GET /categories -> [{ categoryId, categoryName, children: [...] }] */
export async function getCategories() {
  const map = (c) => ({
    id: c.categoryId ?? c.id, name: c.categoryName ?? c.name, count: c.productCount ?? null,
    children: (c.children ?? c.subCategories ?? []).map(map),
  });
  return toList(unwrap(await request('/categories'))).map(map);
}
