import api from './api';

// Các API /users/* của BE trả HTTP 200 kể cả khi lỗi nghiệp vụ (vd đổi mật khẩu sai mật khẩu cũ
// -> { code: 400, message }). Nên phải kiểm tra body.code / body.success, không chỉ dựa vào HTTP status.
const isOk = (body) =>
  body?.success !== false && (body?.code === undefined || body.code === 200 || body.code === 1000);

function unwrap(res) {
  const body = res.data;
  if (!isOk(body)) {
    const err = new Error(body?.message || 'Yêu cầu thất bại');
    err.apiCode = body?.code ?? body?.status;
    err.response = res; // để parseApiError đọc được
    throw err;
  }
  return body;
}

// Khung response mới { success, status, data } – vẫn đọc được khung cũ { code, result }
const payload = (res) => res.data?.data ?? res.data?.result;
const toList = (d) => (Array.isArray(d) ? d : d?.content ?? []);

// GET /users/my -> { code, message, result: { fullName, email, role, ... } }
export const getMyProfile = () =>
  api.get('/users/my').then((res) => {
    const body = res.data;
    // chấp nhận { result }, { data } hoặc trả thẳng object hồ sơ
    return body?.result ?? body?.data ?? (body?.email ? body : null);
  });

// PUT /users/update  { fullName, username, address, phone }
export const updateProfile = (payload) =>
  api.put('/users/update', payload).then((res) => {
    const body = unwrap(res);
    return body.data ?? body.result;
  });

// PUT /users/change-password  { oldPassword, newPassword }
export const changePassword = ({ oldPassword, newPassword }) =>
  api.put('/users/change-password', { oldPassword, newPassword }).then(unwrap);

// ======================= Quản lý tài khoản (MANAGER) =======================
//  GET /users?keyword&role&page&size      -> Page<UserProfileResponse>
//  GET /users/{id}                         -> UserProfileResponse
//  PUT /users/inactive-user | active-user  (body là một UUID JSON trần)
//
// BE CHƯA có: xóa tài khoản, lý do khóa, trạng thái trong bộ lọc, đăng nhập gần nhất / IP.
// Các cờ dưới đây để bật lại phần giao diện tương ứng khi BE bổ sung.
export const USER_DELETE_SUPPORTED = false;
export const LOCK_REASON_SUPPORTED = false;

// Chuẩn hóa field – tên field BE khác thì chỉ sửa ở đây.
// UserProfileResponse hiện: email, username, phone, fullName, address, role, status, createAt
// (chưa có id -> nếu BE thêm userId thì sẽ tự nhận)
export function normalizeUser(u = {}) {
  const email = u.email ?? '';
  return {
    id: u.userId ?? u.id ?? null,
    email,
    username: u.username ?? '',
    name: u.fullName ?? u.fullname ?? (u.username || email),
    phone: u.phone ?? '',
    address: u.address ?? '',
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

// BE nhận body là một UUID trần: @RequestBody UUID -> phải gửi chuỗi JSON "uuid"
export const setUserActive = (id, active) =>
  api
    .put(active ? '/users/active-user' : '/users/inactive-user', JSON.stringify(id), {
      headers: { 'Content-Type': 'application/json' },
    })
    .then((res) => {
      unwrap(res);
      return normalizeUser(payload(res));
    });

// DELETE /users/{id} – chưa có ở BE (xem USER_DELETE_SUPPORTED)
export const deleteUser = (id) => api.delete(`/users/${id}`);

// Thêm tài khoản: BE chỉ có đăng ký công khai. /auth/register -> CUSTOMER, /auth/register-manager -> MANAGER
export const createUser = ({ fullName, email, phone, address, password, role }) =>
  api
    .post(role === 'MANAGER' ? '/auth/register-manager' : '/auth/register', {
      fullname: fullName,
      username: email.split('@')[0],
      email,
      phone,
      address,
      password,
    })
    .then(payload);

// Đơn hàng của một user: GET /order/admin?userId=...
// (README ghi BE đọc bộ lọc từ request body của GET – nếu BE chưa đọc query param thì danh sách sẽ là tất cả đơn)
export const getUserOrders = (userId, { page = 0, size = 5 } = {}) =>
  api
    .get('/order/admin', { params: { userId, page, size, sort: 'orderDate,desc' } })
    .then((res) => {
      const p = payload(res);
      return { content: toList(p), totalElements: p?.totalElements ?? toList(p).length };
    });
