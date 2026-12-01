import api from './axiosClient';
import { register, registerManager } from './authService';
import { localize } from '../utils/apiError';

// Các API /users/* trả khung Response<T>: { success, status, message, data, errors, timestamp }.
// Vẫn kiểm tra body.success / body.code, không chỉ dựa vào HTTP status.
const isOk = (body) =>
  body?.success !== false && (body?.code === undefined || body.code === 200 || body.code === 1000);

function unwrap(res) {
  const body = res.data;
  if (!isOk(body)) {
    const err = new Error(localize(body?.code ?? body?.status ?? null, res.status, body?.message));
    err.apiCode = body?.code ?? body?.status;
    err.response = res; // để parseApiError đọc được
    throw err;
  }
  return body;
}

// Khung response mới { success, status, data } – vẫn đọc được khung cũ { code, result }
const payload = (res) => res.data?.data ?? res.data?.result;
const toList = (d) => (Array.isArray(d) ? d : d?.content ?? []);

// GET /users/my -> UserProfileResponse { id, email, phone, fullName, address, role, status, avatar, createAt }
export const getMyProfile = () =>
  api.get('/users/my').then((res) => {
    const body = res.data;
    // chấp nhận { data }, { result } hoặc trả thẳng object hồ sơ
    return body?.data ?? body?.result ?? (body?.email ? body : null);
  });

// PUT /users/update  { fullName, phone, address, avatar, publicId }  (BE KHÔNG còn username)
// Các trường bỏ trống (undefined) sẽ không gửi; phone rỗng "" sẽ bị BE từ chối vì sai pattern.
export const updateProfile = ({ fullName, phone, address, avatar, publicId }) =>
  api
    .put('/users/update', { fullName, phone: phone || undefined, address, avatar, publicId })
    .then((res) => {
      const body = unwrap(res);
      return body.data ?? body.result;
    });

// PUT /users/change-password  { oldPassword, newPassword }
export const changePassword = ({ oldPassword, newPassword }) =>
  api.put('/users/change-password', { oldPassword, newPassword }).then(unwrap);

// ======================= Quản lý tài khoản (MANAGER) =======================
//  GET /users?keyword&role&page&size      -> Page<UserProfileResponse>
//  GET /users/{id}                         -> UserProfileResponse
//  PUT /users/{id}/inactive-user | /users/{id}/active-user   (id là path variable, KHÔNG có body)
//
// BE CHƯA có: xóa tài khoản, lý do khóa, trạng thái trong bộ lọc, đăng nhập gần nhất / IP.
// Các cờ dưới đây để bật lại phần giao diện tương ứng khi BE bổ sung.
export const USER_DELETE_SUPPORTED = false;
export const LOCK_REASON_SUPPORTED = false;

// Chuẩn hóa field – tên field BE khác thì chỉ sửa ở đây.
// UserProfileResponse hiện: id, email, phone, fullName, address, role, status, avatar, createAt
export function normalizeUser(u = {}) {
  const email = u.email ?? '';
  return {
    id: u.id ?? u.userId ?? null,
    email,
    username: u.username ?? '', // BE đã bỏ username; giữ lại để các trang cũ không vỡ
    name: u.fullName ?? u.fullname ?? (u.username || email),
    phone: u.phone ?? '',
    address: u.address ?? '',
    avatar: u.avatar ?? null,
    role: String(u.role ?? 'CUSTOMER').replace(/^ROLE_/, '').toUpperCase(),
    status: u.status ?? 'ACTIVE', // 'ACTIVE' | 'INACTIVE' | 'PENDING'
    createdAt: u.createAt ?? u.createdAt ?? null,
    lockReason: u.lockReason ?? null,
    lockedBy: u.lockedBy ?? null,
    lockedAt: u.lockedAt ?? null,
  };
}

const toPage = (p) => ({
  content: toList(p).map(normalizeUser),
  totalElements: p?.totalElements ?? toList(p).length,
  totalPages: p?.totalPages ?? 1,
});

// Một trang từ BE (lọc theo keyword + role ở server)
export const listUsers = ({ keyword, role, page = 0, size = 10 } = {}) =>
  api
    .get('/users', { params: { keyword: keyword || '', role: role || undefined, page, size } })
    .then((res) => toPage(payload(res)));

// BE không có tham số status -> khi cần lọc theo trạng thái thì gom hết (100 dòng/trang) rồi lọc ở FE
export async function listAllUsers({ keyword, role, cap = 2000 } = {}) {
  const PAGE_SIZE = 100;
  const items = [];
  let totalPages = 1;
  for (let page = 0; page < totalPages && items.length < cap; page++) {
    const p = await listUsers({ keyword, role, page, size: PAGE_SIZE });
    items.push(...p.content);
    totalPages = p.totalPages;
  }
  return items;
}

export const getUser = (id) => api.get(`/users/${id}`).then((res) => normalizeUser(payload(res)));

// PUT /users/{id}/active-user | /users/{id}/inactive-user -> UserProfileResponse đã cập nhật
export const setUserActive = (id, active) =>
  api.put(`/users/${id}/${active ? 'active-user' : 'inactive-user'}`).then((res) => {
    unwrap(res);
    return normalizeUser(payload(res));
  });

// DELETE /users/{id} – chưa có ở BE (xem USER_DELETE_SUPPORTED)
export const deleteUser = (id) => api.delete(`/users/${id}`);

// Giữ tên cũ để AdminUsersPage hiện tại không vỡ build.
// LƯU Ý: BE giờ CHỈ GỬI OTP chứ chưa tạo tài khoản -> dùng trang /admin/users/new (có bước nhập OTP).
export const createUser = ({ role, ...rest }) => (role === 'MANAGER' ? registerManager(rest) : register(rest));

// Đơn hàng của một user: GET /order/admin?userId=...
// (README ghi BE đọc bộ lọc từ request body của GET – nếu BE chưa đọc query param thì danh sách sẽ là tất cả đơn)
export const getUserOrders = (userId, { page = 0, size = 5 } = {}) =>
  api
    .get('/order/admin', { params: { userId, page, size, sort: 'orderDate,desc' } })
    .then((res) => {
      const p = payload(res);
      return { content: toList(p), totalElements: p?.totalElements ?? toList(p).length };
    });