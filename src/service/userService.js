import api from './api';

// GET /users/my -> { code, message, result: { fullName, email, role, ... } }
export const getMyProfile = () =>
  api.get('/users/my').then((res) => {
    const body = res.data;
    // chấp nhận { result }, { data } hoặc trả thẳng object hồ sơ
    return body?.result ?? body?.data ?? (body?.email ? body : null);
  });
// PUT /users/update  { fullName, username, address, phone }
export const updateProfile = (payload) =>
  api.put('/users/update', payload).then((res) => res.data.result);

// PUT /users/change-password  { oldPassword, newPassword }
export const changePassword = ({ oldPassword, newPassword }) =>
  api.put('/users/change-password', { oldPassword, newPassword });
