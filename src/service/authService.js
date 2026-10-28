import api from './api';
import { getRefreshToken } from '../utils/token';

// POST /auth/login -> { success, status, message, data: { accessToken, refreshToken } }
export const login = ({ email, password }) =>
  api.post('/auth/login', { email, password }).then((res) => res.data.data);

export const logout = () =>
  api.post('/auth/logout', { refreshToken: getRefreshToken() });
