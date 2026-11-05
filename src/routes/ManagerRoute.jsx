import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { isManager } from '../utils/roles';
import ForbiddenPage from '../pages/ForbiddenPage';

// Khu quản trị: chưa đăng nhập -> /login; không phải MANAGER -> trang 403
export default function ManagerRoute() {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
  return isManager(user) ? <Outlet /> : <ForbiddenPage />;
}
