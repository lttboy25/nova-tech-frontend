import axios from 'axios';
import { API_URL } from '../config/env';
import {
  clearTokens,
  getAccessToken,
  getRefreshToken,
  isRemembered,
  saveTokens,
} from '../utils/token';
import { localize } from '../utils/apiError';

const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
});

// Các endpoint /auth/* CÔNG KHAI: không gắn access token
// (Spring Security sẽ trả 401 nếu gửi token cũ/hết hạn lên endpoint public).
// LƯU Ý: /auth/register-manager KHÔNG nằm trong danh sách này vì BE yêu cầu
// @PreAuthorize("hasRole('MANAGER')") -> bắt buộc phải gửi token.
const PUBLIC_AUTH_URLS = new Set([
  '/auth/login',
  '/auth/refresh',
  '/auth/logout', // token nằm trong body (LogoutRequest)
  '/auth/register',
  '/auth/register/verify',
  '/auth/forgot-password',
  '/auth/verify-otp',
]);

const isPublicAuthUrl = (url = '') => PUBLIC_AUTH_URLS.has(url.split('?')[0]);

api.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token && !isPublicAuthUrl(config.url)) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let refreshPromise = null;

function refreshAccessToken() {
  if (!refreshPromise) {
    refreshPromise = axios
      .post(`${API_URL}/auth/refresh`, { refreshToken: getRefreshToken() })
      .then((res) => {
        const tokens = res.data.data;
        saveTokens(tokens, isRemembered());
        return tokens.accessToken;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

// 401 -> thử refresh 1 lần, thất bại thì đăng xuất
api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    const status = error.response?.status;

    if (status === 401 && original && !original._retry && !isPublicAuthUrl(original.url) && getRefreshToken()) {
      original._retry = true;
      try {
        const newToken = await refreshAccessToken();
        original.headers.Authorization = `Bearer ${newToken}`;
        return api(original);
      } catch {
        clearTokens();
        window.dispatchEvent(new Event('auth:logout'));
      }
    }
    // Không để thông báo kỹ thuật/tiếng Anh của BE (vd "Uncategorized exception") lọt ra giao diện:
    // mọi chỗ đọc error.response.data.message hoặc error.message đều nhận câu tiếng Việt thân thiện.
    const data = error.response?.data;
    if (data && typeof data === 'object') {
      if (data.rawMessage === undefined) data.rawMessage = data.message; // giữ bản gốc để debug
      data.message = localize(data.status ?? null, error.response.status, data.rawMessage);
      error.message = data.message;
    } else if (!error.response) {
      error.message = 'Không thể kết nối máy chủ. Vui lòng thử lại sau.';
    }
    return Promise.reject(error);
  }
);

export default api;