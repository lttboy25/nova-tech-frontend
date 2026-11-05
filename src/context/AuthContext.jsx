import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import * as authService from '../service/authService';
import { getMyProfile } from '../service/userService';
import { clearTokens, getAccessToken, saveTokens } from '../utils/token';
import { decodeJwt } from '../utils/jwt';
import { useToast } from './ToastContext';

export const AuthContext = createContext(null);

// Dự phòng khi chưa lấy được hồ sơ: dựng user tạm từ JWT (sub = email, claim role)
function userFromToken(token) {
  const payload = decodeJwt(token);
  return payload ? { email: payload.sub, role: payload.role, fullName: '' } : null;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  // Khôi phục phiên đăng nhập khi tải lại trang
  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!getAccessToken()) {
        setLoading(false);
        return;
      }
      try {
        const profile = await getMyProfile();
        if (!cancelled) setUser(profile || userFromToken(getAccessToken()));
      } catch {
        // 401 -> interceptor đã xoá token; lỗi mạng -> giữ phiên bằng thông tin từ JWT
        if (!cancelled) setUser(userFromToken(getAccessToken()));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // api.js phát sự kiện này khi refresh token thất bại
  useEffect(() => {
    const onForcedLogout = () => {
      setUser(null);
      toast.error('Phiên đăng nhập đã hết hạn', 'Vui lòng đăng nhập lại để tiếp tục.');
    };
    window.addEventListener('auth:logout', onForcedLogout);
    return () => window.removeEventListener('auth:logout', onForcedLogout);
  }, [toast]);

  const login = useCallback(async ({ email, password, remember }) => {
    const tokens = await authService.login({ email, password });
    saveTokens(tokens, remember);
    let profile = null;
    try {
      profile = await getMyProfile();
    } catch (err) {
      console.warn('GET /users/my lỗi:', err);
    }
    if (!profile) profile = userFromToken(tokens.accessToken); // dự phòng khi rỗng
    setUser(profile);
    return profile;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch {
      /* bỏ qua: dù BE lỗi vẫn đăng xuất phía client */
    }
    clearTokens();
    setUser(null);
  }, []);

  // Gộp thông tin mới vào user hiện tại (sau khi cập nhật hồ sơ)
  const updateUser = useCallback((patch) => setUser((u) => ({ ...u, ...patch })), []);

  const value = useMemo(
    () => ({ user, loading, isAuthenticated: !!user, login, logout, updateUser }),
    [user, loading, login, logout, updateUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
