import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

// Chưa đăng nhập -> chuyển về /login, đăng nhập xong quay lại trang đang vào
export default function ProtectedRoute() {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return null;
  return user ? <Outlet /> : <Navigate to="/login" replace state={{ from: location }} />;
}
