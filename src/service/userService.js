import api from './api';

// Các API /users/* của BE trả HTTP 200 kể cả khi lỗi nghiệp vụ (vd đổi mật khẩu sai mật khẩu cũ
// -> { code: 400, message }). Nên phải kiểm tra body.code, không chỉ dựa vào HTTP status.
const isOk = (body) => body?.code === undefined || body.code === 200 || body.code === 1000;

function unwrap(res) {
  const body = res.data;
  if (!isOk(body)) {
    const err = new Error(body?.message || 'Yêu cầu thất bại');
    err.apiCode = body?.code;
    err.response = res; // để parseApiError đọc được
    throw err;
  }
  return body;
}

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
