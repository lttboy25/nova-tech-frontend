import { Link, useNavigate } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import Logo from '../components/Logo';
import Button from '../components/Button';
import { useAuth } from '../hooks/useAuth';
import { getInitials } from '../utils/format';

// 403 – tài khoản đã đăng nhập nhưng không đủ quyền (vd CUSTOMER vào /admin)
export default function ForbiddenPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const switchAccount = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <header className="border-b border-gray-200">
        <div className="mx-auto flex h-16 max-w-container items-center justify-between px-4 sm:px-6">
          <Logo />
          {user && (
            <span className="flex size-9 items-center justify-center rounded-full bg-green-100 text-sm font-semibold text-green-700">
              {getInitials(user.fullName || user.email)}
            </span>
          )}
        </div>
      </header>

      <main className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
        <div className="relative">
          <span aria-hidden="true" className="select-none text-[120px] font-extrabold leading-none text-green-100 sm:text-[220px]">
            403
          </span>
          <span className="absolute -bottom-5 left-1/2 flex size-14 -translate-x-1/2 items-center justify-center rounded-full border border-green-200 bg-white text-green-600 sm:size-16">
            <ShieldAlert size={28} strokeWidth={1.5} />
          </span>
        </div>
        <h1 className="mt-14 text-2xl font-semibold text-gray-900 sm:text-[32px] sm:leading-10">Bạn không có quyền truy cập</h1>
        <p className="mt-2 text-gray-600">Trang này dành cho quản trị viên.</p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Button as={Link} to="/" size="l">Về trang chủ</Button>
          <Button variant="secondary" size="l" onClick={switchAccount}>Đăng nhập tài khoản khác</Button>
        </div>
      </main>

      <footer className="border-t border-gray-200 bg-gray-50 py-5 text-center text-sm text-gray-600">
        © 2026 NOVATECH. Bảo lưu mọi quyền. Hotline 1900 0000
      </footer>
    </div>
  );
}
