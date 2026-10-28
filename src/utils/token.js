// "Ghi nhớ đăng nhập" bật  -> lưu localStorage (còn sau khi đóng trình duyệt)
// "Ghi nhớ đăng nhập" tắt  -> lưu sessionStorage (mất khi đóng tab)
const ACCESS_KEY = 'nt_access_token';
const REFRESH_KEY = 'nt_refresh_token';

export const getAccessToken = () =>
  localStorage.getItem(ACCESS_KEY) || sessionStorage.getItem(ACCESS_KEY);

export const getRefreshToken = () =>
  localStorage.getItem(REFRESH_KEY) || sessionStorage.getItem(REFRESH_KEY);

export const isRemembered = () => !!localStorage.getItem(REFRESH_KEY);

export function clearTokens() {
  [localStorage, sessionStorage].forEach((s) => {
    s.removeItem(ACCESS_KEY);
    s.removeItem(REFRESH_KEY);
  });
}

export function saveTokens({ accessToken, refreshToken }, remember = false) {
  clearTokens();
  const store = remember ? localStorage : sessionStorage;
  store.setItem(ACCESS_KEY, accessToken);
  store.setItem(REFRESH_KEY, refreshToken);
}
