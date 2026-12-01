import { localize } from '../utils/apiError';

/**
 * API đánh giá sản phẩm (BE: ReviewController, /reviews/**).
 * Dùng fetch riêng giống productApi.js để không phụ thuộc service/api.js.
 */
const BASE = import.meta.env.VITE_API_BASE ?? '/api';

function authHeaders() {
  const keys = ['nt_access_token', 'accessToken', 'token', 'access_token', 'jwt'];
  const t = keys.map((k) => localStorage.getItem(k) || sessionStorage.getItem(k)).find(Boolean);
  return t ? { Authorization: `Bearer ${t}` } : {};
}

async function request(path, { params, auth = false, ...opts } = {}) {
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
  return body && typeof body === 'object' && 'data' in body ? body.data : body;
}

export function normalizeReview(r) {
  return {
    id: r.reviewId,
    userId: r.userId,
    userName: r.userName || 'Khách hàng',
    avatar: r.userAvatar || null,
    rating: Number(r.rating) || 0,
    comment: r.comment || '',
    createdAt: r.createdAt,
    edited: Boolean(r.updatedAt),
  };
}

/** GET /reviews/product/{id}?rating&page&size -> { items, total, totalPages, last } */
export async function getReviews(productId, { rating, page = 0, size = 5 } = {}) {
  const d = await request(`/reviews/product/${productId}`, { params: { rating, page, size } });
  return {
    items: (d?.content ?? []).map(normalizeReview),
    total: d?.totalElements ?? 0,
    totalPages: d?.totalPages ?? 0,
    last: d?.last ?? true,
  };
}

/** GET /reviews/product/{id}/summary -> { average, count, counts: {5: n, ..., 1: n} } */
export async function getReviewSummary(productId) {
  const d = await request(`/reviews/product/${productId}/summary`);
  const counts = {};
  for (let s = 5; s >= 1; s--) counts[s] = Number(d?.ratingCounts?.[s] ?? 0);
  return { average: d?.averageRating ?? null, count: Number(d?.reviewCount ?? 0), counts };
}

/** GET /reviews/me/product/{id} -> { canReview, reason, myReview } (cần đăng nhập) */
export async function getMyReviewStatus(productId) {
  const d = await request(`/reviews/me/product/${productId}`, { auth: true });
  return {
    canReview: Boolean(d?.canReview),
    reason: d?.reason ?? '',
    myReview: d?.myReview ? normalizeReview(d.myReview) : null,
  };
}

export async function createReview(productId, { rating, comment }) {
  return normalizeReview(await request(`/reviews/product/${productId}`, {
    method: 'POST', auth: true, body: JSON.stringify({ rating, comment }),
  }));
}

export async function updateReview(reviewId, { rating, comment }) {
  return normalizeReview(await request(`/reviews/${reviewId}`, {
    method: 'PUT', auth: true, body: JSON.stringify({ rating, comment }),
  }));
}

export async function deleteReview(reviewId) {
  await request(`/reviews/${reviewId}`, { method: 'DELETE', auth: true });
}

/** Manager: GET /reviews?keyword&rating&page&size -> { items, total, totalPages } */
export async function searchReviews({ keyword, rating, page = 0, size = 20 } = {}) {
  const d = await request('/reviews', { auth: true, params: { keyword, rating, page, size } });
  return {
    items: (d?.content ?? []).map((r) => ({ ...normalizeReview(r), productId: r.productId, productName: r.productName ?? '', userEmail: r.userEmail ?? '' })),
    total: d?.totalElements ?? 0,
    totalPages: d?.totalPages ?? 0,
  };
}
