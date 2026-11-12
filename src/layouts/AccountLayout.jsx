import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { ChevronRight, History, KeyRound, Package, User } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { getInitials } from '../utils/format';

const MENU = [
  { to: '/profile', label: 'Thông tin cá nhân', icon: User },
  { to: '/profile/change-password', label: 'Đổi mật khẩu', icon: KeyRound },
  { to: '/orders', label: 'Đơn hàng của tôi', icon: Package },
  { to: '/orders/history', label: 'Lịch sử mua hàng', icon: History },
];

export default function AccountLayout() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const current =
    MENU.find((m) => m.to === pathname)?.label ||
    (pathname.startsWith('/orders/') ? 'Chi tiết đơn hàng' : 'Tài khoản');
  const name = user?.fullName || user?.email || '';

  return (
    <div className="mx-auto max-w-container px-4 py-6 sm:px-6 sm:py-8">
      <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 text-sm text-gray-500">
        <Link to="/" className="hover:text-green-700">Trang chủ</Link>
        <ChevronRight size={14} />
        <span>Tài khoản</span>
        <ChevronRight size={14} />
        <span className="text-gray-900">{current}</span>
      </nav>

      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        <aside className="h-fit rounded-xl border border-gray-200 bg-white p-5 shadow-card">
          <div className="border-b border-gray-200 pb-5 text-center">
            <span className="mx-auto flex h-[72px] w-[72px] items-center justify-center rounded-full bg-green-100 text-2xl font-semibold text-green-700">
              {getInitials(name)}
            </span>
            <p className="mt-3 font-semibold text-gray-900">{user?.fullName || 'Khách hàng'}</p>
            <p className="truncate text-sm text-gray-600">{user?.email}</p>
          </div>
          <ul className="mt-4 space-y-1">
            {MENU.map(({ to, label, icon: Icon }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  end
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm ${
                      isActive ? 'bg-green-50 font-medium text-green-700' : 'text-gray-600 hover:bg-gray-50'
                    }`
                  }
                >
                  <Icon size={18} strokeWidth={1.5} />
                  {label}
                </NavLink>
              </li>
            ))}
          </ul>
        </aside>

        <Outlet />
      </div>
    </div>
  );
}
