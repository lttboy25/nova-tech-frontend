import { Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

// Đã đăng nhập thì không cho vào /login, /register... nữa
export default function GuestOnly({ children }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  return user ? <Navigate to="/" replace /> : children;
}
