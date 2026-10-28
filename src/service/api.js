import axios from 'axios';
import { API_URL } from '../config/env';
import {
  clearTokens,
  getAccessToken,
  getRefreshToken,
  isRemembered,
  saveTokens,
} from '../utils/token';

const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
});

const isAuthUrl = (url = '') => url.startsWith('/auth/');

// Gắn access token vào mọi request, TRỪ /auth/*
// (Spring Security sẽ trả 401 nếu gửi token cũ/hết hạn lên endpoint public)
api.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token && !isAuthUrl(config.url)) {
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

    if (status === 401 && original && !original._retry && !isAuthUrl(original.url) && getRefreshToken()) {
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
    return Promise.reject(error);
  }
);

export default api;
