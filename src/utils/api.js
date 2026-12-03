import axiosClient from '../service/axiosClient';
import { CART_EVENT } from '../service/cartService';
/**
 * Lớp gọi API. Mọi giả định về backend nằm ở file này — nếu response thật
 * khác, chỉ cần sửa ở đây.
 *
 * Backend (AiController):  POST /ai/consult   body: { message }
 *   -> Response<ConsultResponse> = { ..., data: { answer: string, productIds: UUID[], cartAdded: [...] } }
 */
async function request(path, options = {}) {
  try {
    const response = await axiosClient.request({
      url: path,
      method: options.method,
      data: options.body,
      headers: options.headers,
    });
    return response.data;
  } catch (error) {
    if (error.response?.status === 401 || error.response?.status === 403) {
      throw new Error('Vui lòng đăng nhập để dùng tư vấn AI.');
    }
    throw error;
  }
}

// Bóc lớp bọc Response<T> { code, message, data }
const unwrap = (body) => (body && typeof body === 'object' && 'data' in body ? body.data : body);

export async function consult(message, conversationId) {
  const data = unwrap(
    await request('/ai/consult', {
      method: 'POST',
      body: { message, conversationId },
    })
  );
  const cartAdded = data?.cartAdded ?? [];
  if (cartAdded.length) window.dispatchEvent(new CustomEvent(CART_EVENT)); // Header cập nhật số trên giỏ
  return { answer: data?.answer ?? '', productIds: data?.productIds ?? [], cartAdded };
}
// Lịch sử chat của hội thoại (chỉ của người đang đăng nhập): [{ role: 'user' | 'ai', text, productIds }]
export async function getHistory(conversationId) {
  const data = unwrap(await request(`/ai/conversations/${encodeURIComponent(conversationId)}`, { method: 'GET' }));
  return Array.isArray(data) ? data : [];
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
