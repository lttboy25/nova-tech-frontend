import { localize } from './apiError.js';
import { API_URL } from '../config/env.js'; // sửa đường dẫn cho đúng file chứa API_URL
/**
 * Lớp gọi API. Mọi giả định về backend nằm ở file này — nếu response thật
 * khác, chỉ cần sửa ở đây.
 *
 * Backend (AiController):  POST /ai/consult   body: { message }
 *   -> Response<ConsultResponse> = { ..., data: { answer: string, productIds: UUID[] } }
 */
const BASE = API_URL;

// Token đăng nhập (nếu /ai/consult yêu cầu JWT). Dán token vào localStorage:
//   localStorage.setItem('accessToken', '<jwt>')
function authHeaders() {
  const token = ['accessToken', 'token', 'access_token', 'jwt'].map((k) => localStorage.getItem(k)).find(Boolean);
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function request(path, options = {}) {
  const res = await fetch(BASE + path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'ngrok-skip-browser-warning': 'true',
      ...authHeaders(),
      ...options.headers,
    },
  });
  let body = null;
  try {
    body = await res.json();
  } catch {
    /* body rỗng hoặc không phải JSON */
  }
  if (!res.ok) {
    // Câu tiếng Việt thân thiện thay cho thông báo kỹ thuật của BE (vd "Uncategorized exception")
    const msg = res.status === 401 || res.status === 403
      ? 'Vui lòng đăng nhập để dùng tư vấn AI.'
      : localize(body?.status ?? body?.code ?? null, res.status, body?.message);
    throw new Error(msg);
  }
  return body;
}

// Bóc lớp bọc Response<T> { code, message, data }
const unwrap = (body) => (body && typeof body === 'object' && 'data' in body ? body.data : body);

export async function consult(message, conversationId) {
  const data = unwrap(
    await request('/ai/consult', {
      method: 'POST',
      body: JSON.stringify({ message, conversationId }),
    })
  );
  return { answer: data?.answer ?? '', productIds: data?.productIds ?? [] };
}
/**
 * ASSUMPTION: backend có API lấy chi tiết sản phẩm theo id: GET /products/{id}
 * (không có trong file ai.zip). Nếu endpoint khác, sửa đường dẫn bên dưới.
 */
export async function getProduct(id) {
  return normalizeProduct(unwrap(await request(`/products/${id}`)));
}

// Chuẩn hóa dữ liệu sản phẩm -> shape mà ProductCard dùng. Sửa tên field ở đây nếu khác.
export function normalizeProduct(p) {
  const brand = typeof p.brand === 'object' && p.brand ? p.brand.brandName : p.brand ?? p.brandName ?? '';
  const img = p.primaryImageUrl ?? p.imageUrl ?? p.thumbnail ?? p.image ?? p.images?.[0];
  return {
    id: p.productId ?? p.id,
    name: p.name ?? p.productName ?? 'Sản phẩm',
    brand,
    price: Number(p.price),
    image: typeof img === 'string' ? img : img?.url ?? img?.imageUrl ?? null,
    // Backend AI hiện chưa trả điểm phù hợp / ưu điểm -> chỉ hiện khi có dữ liệu
    score: p.matchScore ?? null,
    highlights: Array.isArray(p.highlights) ? p.highlights : [],
  };
}
