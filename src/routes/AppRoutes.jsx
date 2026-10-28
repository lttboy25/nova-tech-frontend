import { Route, Routes } from 'react-router-dom';
import AuthLayout from '../layouts/AuthLayout';
import MainLayout from '../layouts/MainLayout';
import LoginPage from '../pages/LoginPage';
import HomePage from '../pages/HomePage';
import PlaceholderPage from '../pages/PlaceholderPage';
import GuestOnly from './GuestOnly';

export default function AppRoutes() {
  return (
    <Routes>
      {/* Nhóm trang xác thực (bố cục 2 cột) */}
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<GuestOnly><LoginPage /></GuestOnly>} />
        {/* TODO: /register, /forgot-password, /reset-password */}
      </Route>

      {/* Nhóm trang khách (TopBar + Header + Footer) */}
      <Route element={<MainLayout />}>
        <Route index element={<HomePage />} />
        <Route path="*" element={<PlaceholderPage />} />
      </Route>
    </Routes>
  );
}
