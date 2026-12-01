import { Navigate, Route, Routes } from "react-router-dom";
import AuthLayout from '../layouts/AuthLayout';
import LoginPage from '../pages/LoginPage';
import MainLayout from "../layouts/MainLayout";
import AccountLayout from "../layouts/AccountLayout";
import RegisterPage from "../pages/RegisterPage";
import ForgotPasswordPage from "../pages/ForgotPasswordPage";
import ResetPasswordPage from "../pages/ResetPasswordPage";
import HomePage from "../pages/HomePage";
import AboutPage from "../pages/AboutPage";
import SupportPage from "../pages/SupportPage";
import ProfilePage from "../pages/ProfilePage";
import ChangePasswordPage from "../pages/ChangePasswordPage";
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
import AdminDashboardPage from "../pages/admin/AdminDashboardPage";
import AdminPlaceholderPage from "../pages/admin/AdminPlaceholderPage";
import AdminCategoriesPage from "../pages/admin/AdminCategoriesPage";
import AdminCategoryDetailPage from "../pages/admin/AdminCategoryDetailPage";
import AdminUsersPage from "../pages/admin/AdminUsersPage";
import AdminUserDetailPage from "../pages/admin/AdminUserDetailPage";
import AdminAuditLogsPage from "../pages/admin/AdminAuditLogsPage.jsx";
import AdminReviewsPage from "../pages/admin/AdminReviewsPage.jsx";
import AdminPaymentsPage from "../pages/admin/AdminPaymentsPage.jsx";
import AdminShippingPage from "../pages/admin/AdminShippingPage.jsx";
import AdminShippingDetailPage from "../pages/admin/AdminShippingDetailPage.jsx";
import AiAdvisorPage from '../pages/admin/AiAdvisorPage.jsx';
import ProductsPage from '../pages/ProductsPage';
import ProductDetailPage from '../pages/ProductDetailPage';
import PaymentPage from '../pages/PaymentPage';
import NotFoundPage from '../pages/NotFoundPage';
import BrandPage from "../pages/BrandPage.jsx";
import AdminBrandsPage from "../pages/admin/AdminBrandsPage.jsx";
import AdminBrandProductsPage from "../pages/admin/AdminBrandProductsPage.jsx";
import AdminProductsPage from "../pages/admin/AdminProductsPage.jsx";
import AdminProductFormPage from "../pages/admin/AdminProductFormPage.jsx";
import AdminProductImagesPage from "../pages/admin/AdminProductImagePage.jsx";
import AdminProductOutOfStockPage from "../pages/admin/AdminProductOutOfStockPage.jsx";
import VerifyRegisterPage from "../pages/VerifyRegisterPage";
import AdminCreateUserPage from "../pages/admin/AdminCreateUserPage";
import CategoryPage from "../pages/CategoryPage";
import AdminAuditLogDetailPage from "../pages/admin/AdminAuditLogDetailPage"
import StorefrontRoute from "./StorefrontRoute";
import AdminStatisticsPage from "../pages/admin/AdminStatisticsPage.jsx";
import ResetPasswordSuccessPage from "../pages/ResetPasswordSuccessPage";
import AdminBehaviorPage from "../pages/admin/AdminBehaviorPage.jsx";



export default function AppRoutes() {
  return (
      <Routes>
        {/* Nhóm trang xác thực (bố cục 2 cột) */}
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<GuestOnly><LoginPage /></GuestOnly>} />
          <Route path="/register" element={<GuestOnly><RegisterPage /></GuestOnly>} />
          <Route path="/register/verify" element={<GuestOnly><VerifyRegisterPage /></GuestOnly>} />
          <Route path="/forgot-password" element={<GuestOnly><ForgotPasswordPage /></GuestOnly>} />
          <Route path="/reset-password" element={<GuestOnly><ResetPasswordPage /></GuestOnly>} />
          <Route path="/reset-password/success" element={<GuestOnly><ResetPasswordSuccessPage /></GuestOnly>} />        </Route>

        {/* 2. Khu khách: Guest + Customer, KHÔNG cho Manager */}
        <Route element={<StorefrontRoute />}>
          <Route element={<MainLayout />}>

            {/* 2a. Public: Guest xem được */}
            <Route index element={<HomePage />} />
            <Route path="/products" element={<ProductsPage />} />
            <Route path="/products/:id" element={<ProductDetailPage />} />
            <Route path="/brands/:id" element={<BrandPage />} />
            <Route path="/categories/:id" element={<CategoryPage />} />
            <Route path="/search" element={<ProductsPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/support/:slug" element={<SupportPage />} />
            {/* Giỏ hàng: Guest xem được giỏ tạm (sessionStorage); đặt hàng vẫn cần đăng nhập */}
            <Route path="/cart" element={<CartPage />} />

            {/* 2b. Cần đăng nhập: Customer */}
            <Route element={<ProtectedRoute />}>
              <Route path="/ai-advisor" element={<AiAdvisorPage />} />  {/* xem lưu ý bên dưới */}
              <Route path="/checkout" element={<CheckoutPage />} />
              <Route path="/order-result/:orderId" element={<OrderResultPage />} />
              <Route path="/payment/:orderId" element={<PaymentPage />} />
              <Route path="/orders/:id/receipt" element={<ReceiptPage />} />

              <Route element={<AccountLayout />}>
                <Route path="/profile" element={<ProfilePage />} />
                <Route path="/profile/change-password" element={<ChangePasswordPage />} />
                <Route path="/orders" element={<OrdersPage />} />
                <Route path="/orders/history" element={<OrderHistoryPage />} />
                <Route path="/orders/:id" element={<OrderDetailPage />} />
              </Route>
            </Route>

            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Route>

        {/* Khu quản trị – chỉ MANAGER */}
        <Route element={<ManagerRoute />}>
          <Route element={<AdminLayout />}>
            <Route path="/admin" element={<AdminDashboardPage />} />
            <Route path="/admin/statistics" element={<AdminStatisticsPage />} />
            <Route path="/admin/behavior" element={<AdminBehaviorPage />} />
            <Route path="/admin/categories" element={<AdminCategoriesPage />} />
            <Route path="/admin/categories/:id" element={<AdminCategoryDetailPage />} />
            <Route path="/admin/shipping" element={<AdminShippingPage />} />
            <Route path="/admin/shipping/:orderId" element={<AdminShippingDetailPage />} />
            <Route path="/admin/payments" element={<AdminPaymentsPage />} />
            <Route path="/admin/products" element={<AdminProductsPage />} />
            <Route path="/admin/brands" element={<AdminBrandsPage />} />
            <Route path="/admin/users" element={<AdminUsersPage />} />
            <Route path="/admin/users/new" element={<AdminCreateUserPage />} />
            <Route path="/admin/users/:id" element={<AdminUserDetailPage />} />
            <Route path="/admin/audit-logs" element={<AdminAuditLogsPage />} />
            <Route path="/admin/reviews" element={<AdminReviewsPage />} />
            <Route path="/admin/audit-logs/:id" element={<AdminAuditLogDetailPage />} />
            <Route path="/admin/orders" element={<AdminOrdersPage />} />
            <Route path="/admin/orders/:id" element={<AdminOrderDetailPage />} />
            <Route path="/admin/receipts" element={<AdminReceiptsPage />} />
            <Route path="/admin/brands/:id/products" element={<AdminBrandProductsPage />} />
            <Route path="/admin/products/new" element={<AdminProductFormPage />} />
            <Route path="/admin/products/:id" element={<AdminProductFormPage />} />
            <Route path="/admin/products/:id/images" element={<AdminProductImagesPage />} />
            <Route path="/admin/products/out-of-stock" element={<AdminProductOutOfStockPage />} />
            <Route path="/admin/*" element={<NotFoundPage />} />
          </Route>
        </Route>
      </Routes>
  );
}
