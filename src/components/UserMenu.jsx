import { useCallback, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronDown, History, KeyRound, LayoutDashboard, LogOut, Package, User } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useClickOutside } from '../hooks/useClickOutside';
import { getInitials } from '../utils/format';
import { isManager } from '../utils/roles';

const ITEMS = [
  { to: '/profile', label: 'Thông tin cá nhân', icon: User },
  { to: '/orders', label: 'Đơn hàng của tôi', icon: Package },
  { to: '/orders/history', label: 'Lịch sử mua hàng', icon: History },
  { to: '/profile/change-password', label: 'Đổi mật khẩu', icon: KeyRound },
];

const ADMIN_ITEM = { to: '/admin', label: 'Trang quản trị', icon: LayoutDashboard };

export default function UserMenu() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const close = useCallback(() => setOpen(false), []);
  useClickOutside(ref, close);

  const items = isManager(user) ? [ADMIN_ITEM, ...ITEMS] : ITEMS;
  const displayName = user?.fullName || user?.email || 'Tài khoản';

  const handleLogout = async () => {
    close();
    await logout();
    navigate('/login');
  };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex items-center gap-2 rounded-lg py-1 pl-1 pr-2 hover:bg-gray-50"
      >
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-green-100 text-sm font-semibold text-green-700">
          {getInitials(displayName)}
        </span>
        <span className="hidden max-w-[140px] truncate text-sm font-medium text-gray-900 md:block">{displayName}</span>
        <ChevronDown size={16} strokeWidth={1.5} className={`text-gray-500 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="absolute right-0 top-12 z-50 w-60 rounded-xl border border-gray-200 bg-white p-1.5 shadow-pop">
          <div className="border-b border-gray-200 px-3 pb-2 pt-1.5">
            <p className="truncate text-sm font-medium text-gray-900">{displayName}</p>
            {user?.email && <p className="truncate text-xs text-gray-500">{user.email}</p>}
          </div>
          <ul className="py-1.5">
            {items.map(({ to, label, icon: Icon }) => (
              <li key={to}>
                <Link
                  to={to}
                  onClick={close}
                  className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-gray-900 hover:bg-green-50 hover:text-green-700"
                >
                  <Icon size={18} strokeWidth={1.5} className="text-gray-500" />
                  {label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="border-t border-gray-200 pt-1.5">
            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-red-600 hover:bg-red-50"
            >
              <LogOut size={18} strokeWidth={1.5} />
              Đăng xuất
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
