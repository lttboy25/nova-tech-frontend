import api from './axiosClient';
import { getAccessToken, getRefreshToken } from '../utils/token';

// POST /auth/login -> { success, status, message, data: { accessToken, refreshToken } }
export const login = ({ email, password }) =>
  api.post('/auth/login', { email, password }).then((res) => res.data.data);

// LogoutRequest của BE bắt buộc có CẢ accessToken lẫn refreshToken
export const logout = () => {
  const accessToken = getAccessToken();
  const refreshToken = getRefreshToken();
  if (!accessToken || !refreshToken) return Promise.resolve();
  return api.post('/auth/logout', { accessToken, refreshToken });
};

// RegisterRequest của BE: { fullName, email, phone, address, password }
// BE CHƯA tạo tài khoản ngay: chỉ gửi OTP về email -> phải gọi verifyRegister để hoàn tất.
const toRegisterBody = ({ fullName, email, phone, address, password }) => ({
  fullName,
  email,
  phone,
  address: address?.trim() || undefined,
  password,
});

// POST /auth/register (công khai) -> tài khoản CUSTOMER
export const register = (payload) =>
  api.post('/auth/register', toRegisterBody(payload)).then((res) => res.data);

// POST /auth/register-manager (chỉ MANAGER đang đăng nhập) -> tài khoản MANAGER
export const registerManager = (payload) =>
  api.post('/auth/register-manager', toRegisterBody(payload)).then((res) => res.data);

// POST /auth/register/verify { email, otp } -> data: { email, password }
export const verifyRegister = ({ email, otp }) =>
  api.post('/auth/register/verify', { email, otp }).then((res) => res.data.data);

export const forgotPassword = (email) => api.post('/auth/forgot-password', { email });

// BE: xác thực OTP rồi tự sinh mật khẩu mới và gửi về email
export const verifyOtp = ({ email, otp }) => api.post('/auth/verify-otp', { email, otp });