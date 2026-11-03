import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

// Chỉ tài khoản MANAGER vào được khu quản trị; chưa đăng nhập -> /login
export default function ManagerRoute() {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
  return user.role === 'MANAGER' ? <Outlet /> : <Navigate to="/" replace />;
}
