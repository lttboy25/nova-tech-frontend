import { Route, Routes } from 'react-router-dom';
import AuthLayout from '../layouts/AuthLayout';
import MainLayout from '../layouts/MainLayout';
import AccountLayout from '../layouts/AccountLayout';
import LoginPage from '../pages/LoginPage';
import RegisterPage from '../pages/RegisterPage';
import ForgotPasswordPage from '../pages/ForgotPasswordPage';
import ResetPasswordPage from '../pages/ResetPasswordPage';
import HomePage from '../pages/HomePage';
import ProfilePage from '../pages/ProfilePage';
import ChangePasswordPage from '../pages/ChangePasswordPage';
import PlaceholderPage from '../pages/PlaceholderPage';
import GuestOnly from './GuestOnly';
import ProtectedRoute from './ProtectedRoute';
import AiAdvisorPage from '../ai-advisor/AiAdvisorPage.jsx';
import ProductsPage from '../pages/ProductsPage';
import ProductDetailPage from '../pages/ProductDetailPage';

export default function AppRoutes() {
  return (
    <Routes>
      {/* Nhóm trang xác thực (bố cục 2 cột) */}
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<GuestOnly><LoginPage /></GuestOnly>} />
        <Route path="/register" element={<GuestOnly><RegisterPage /></GuestOnly>} />
        <Route path="/forgot-password" element={<GuestOnly><ForgotPasswordPage /></GuestOnly>} />
        <Route path="/reset-password" element={<GuestOnly><ResetPasswordPage /></GuestOnly>} />
      </Route>

      {/* Nhóm trang khách (TopBar + Header + Footer) */}
      <Route element={<MainLayout />}>
        <Route index element={<HomePage />} />
          <Route path="/ai-advisor" element={<AiAdvisorPage />} />

      </Route>
      <Route path="/products" element={<ProductsPage />} />
      <Route path="/products/:id" element={<ProductDetailPage />} />
      <Route path="/search" element={<ProductsPage />} />

        {/* Trang tài khoản – cần đăng nhập */}
        <Route element={<ProtectedRoute />}>
          <Route element={<AccountLayout />}>
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/profile/change-password" element={<ChangePasswordPage />} />
        </Route>

        <Route path="*" element={<PlaceholderPage />} />
      </Route>
    </Routes>
  );
}
