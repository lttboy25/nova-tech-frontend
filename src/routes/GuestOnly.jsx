import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { resolvePostLogin } from '../utils/roles';

// Đã đăng nhập thì không cho vào /login, /register... nữa (MANAGER -> /admin, CUSTOMER -> /)
export default function GuestOnly({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return null;
  return user ? <Navigate to={resolvePostLogin(user, location.state?.from)} replace /> : children;
}
