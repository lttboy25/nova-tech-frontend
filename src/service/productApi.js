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
    const err = new Error(body?.message || `Lỗi ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return body;
}

const unwrap = (b) => (b && typeof b === 'object' && 'data' in b ? b.data : b);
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
  const primary = p.primaryImageUrl ?? p.imageUrl ?? null;
  let images = (p.images ?? p.productImages ?? []).map(imgOf).filter(Boolean);
  if (primary) images = [primary, ...images.filter((u) => u !== primary)];

  const rawSpecs = p.specifications ?? p.specs ?? p.attributes ?? [];
  const specs = Array.isArray(rawSpecs)
    ? rawSpecs.map((s) => ({ name: s.name ?? s.attributeName ?? s.specName, value: s.value ?? s.attributeValue ?? s.specValue })).filter((s) => s.name)
    : Object.entries(rawSpecs).map(([name, value]) => ({ name, value: String(value) }));

  const stock = Number(p.stock ?? 0);
  return {
    id: p.productId ?? p.id,
    name: p.name ?? p.productName ?? 'Sản phẩm',
    sku: p.sku ?? p.productCode ?? null,
    brand: p.brandName ?? p.brand?.brandName ?? '',
    brandId: p.brandId ?? p.brand?.brandId ?? null,
    category: p.categoryName ?? p.category?.categoryName ?? '',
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
  };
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

/** ASSUMPTION: GET /categories -> [{ categoryId, categoryName, children: [...] }] */
export async function getCategories() {
  const map = (c) => ({
    id: c.categoryId ?? c.id, name: c.categoryName ?? c.name, count: c.productCount ?? null,
    children: (c.children ?? c.subCategories ?? []).map(map),
  });
  return toList(unwrap(await request('/categories'))).map(map);
}
