import api from './api';
import { getRefreshToken } from '../utils/token';

// POST /auth/login -> { success, status, message, data: { accessToken, refreshToken } }
export const login = ({ email, password }) =>
  api.post('/auth/login', { email, password }).then((res) => res.data.data);

export const logout = () =>
  api.post('/auth/logout', { refreshToken: getRefreshToken() });

// RegisterRequest của BE: { username, fullname, email, password }
export const register = (payload) =>
  api.post('/auth/register', payload).then((res) => res.data.data);

export const forgotPassword = (email) => api.post('/auth/forgot-password', { email });

// BE: xác thực OTP rồi tự sinh mật khẩu mới và gửi về email
export const verifyOtp = ({ email, otp }) => api.post('/auth/verify-otp', { email, otp });
