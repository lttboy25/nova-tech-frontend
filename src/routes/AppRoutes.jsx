import { Navigate, Route, Routes } from "react-router-dom";
import AuthLayout from '../layouts/AuthLayout';
import LoginPage from '../pages/LoginPage';
import AiAdvisorPage from '../ai-advisor/AiAdvisorPage.jsx';
import MainLayout from "../layouts/MainLayout";
import AccountLayout from "../layouts/AccountLayout";
import RegisterPage from "../pages/RegisterPage";
import ForgotPasswordPage from "../pages/ForgotPasswordPage";
import ResetPasswordPage from "../pages/ResetPasswordPage";
import HomePage from "../pages/HomePage";
import ProfilePage from "../pages/ProfilePage";
import ChangePasswordPage from "../pages/ChangePasswordPage";
import PlaceholderPage from "../pages/PlaceholderPage";
import GuestOnly from "./GuestOnly";
import ProtectedRoute from "./ProtectedRoute";
import CartPage from "../pages/CartPage";
import CheckoutPage from "../pages/CheckoutPage";
import OrderResultPage from "../pages/OrderResultPage";
import OrdersPage from "../pages/OrdersPage";
import OrderDetailPage from "../pages/OrderDetailPage";
import OrderHistoryPage from "../pages/OrderHistoryPage";
import ReceiptPage from "../pages/ReceiptPage";
import AdminLayout from "../layouts/AdminLayout";
import ManagerRoute from "./ManagerRoute";
import AdminOrdersPage from "../pages/admin/AdminOrdersPage";
import AdminOrderDetailPage from "../pages/admin/AdminOrderDetailPage";
import AdminReceiptsPage from "../pages/admin/AdminReceiptsPage";

export default function AppRoutes() {
  return (
    <Routes>
      {/* Nhóm trang xác thực (bố cục 2 cột) */}
      <Route element={<AuthLayout />}>
        <Route
          path="/login"
          element={
            <GuestOnly>
              <LoginPage />
            </GuestOnly>
          }
        />
        <Route
          path="/register"
          element={
            <GuestOnly>
              <RegisterPage />
            </GuestOnly>
          }
        />
        <Route
          path="/forgot-password"
          element={
            <GuestOnly>
              <ForgotPasswordPage />
            </GuestOnly>
          }
        />
        <Route
          path="/reset-password"
          element={
            <GuestOnly>
              <ResetPasswordPage />
            </GuestOnly>
          }
        />
      </Route>

      {/* Nhóm trang khách (TopBar + Header + Footer) */}
      <Route element={<MainLayout />}>
        <Route index element={<HomePage />} />
          <Route path="/ai-advisor" element={<AiAdvisorPage />} />

        <Route path="/cart" element={<CartPage />} />

        {/* Trang tài khoản – cần đăng nhập */}
        <Route element={<ProtectedRoute />}>
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/order-result/:orderId" element={<OrderResultPage />} />
          <Route path="/orders/:id/receipt" element={<ReceiptPage />} />

          <Route element={<AccountLayout />}>
            <Route path="/profile" element={<ProfilePage />} />
            <Route
              path="/profile/change-password"
              element={<ChangePasswordPage />}
            />
            <Route path="/orders" element={<OrdersPage />} />
            <Route path="/orders/history" element={<OrderHistoryPage />} />
            <Route path="/orders/:id" element={<OrderDetailPage />} />
          </Route>
        </Route>

        <Route path="*" element={<PlaceholderPage />} />
      </Route>

      {/* Khu quản trị – chỉ MANAGER */}
      <Route element={<ManagerRoute />}>
        <Route element={<AdminLayout />}>
          <Route path="/admin" element={<Navigate to="/admin/orders" replace />} />
          <Route path="/admin/orders" element={<AdminOrdersPage />} />
          <Route path="/admin/orders/:id" element={<AdminOrderDetailPage />} />
          <Route path="/admin/receipts" element={<AdminReceiptsPage />} />
        </Route>
      </Route>
    </Routes>
  );
}
