import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { isManager } from '../utils/roles';

// Khu khách (public + cần đăng nhập): MANAGER không được vào -> đẩy về /admin
export default function StorefrontRoute() {
    const { user, loading } = useAuth();
    if (loading) return null;
    return user && isManager(user) ? <Navigate to="/admin" replace /> : <Outlet />;
}