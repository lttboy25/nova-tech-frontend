import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  ChevronRight,
  CreditCard,
  FileText,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  ScrollText,
  ShoppingBag,
  Tag,
  Truck,
  Users,
  X,
  MousePointerClick,
  MessageSquareText,
} from 'lucide-react';
import Logo from '../components/Logo';
import { useAuth } from '../hooks/useAuth';
import { getInitials } from '../utils/format';

// Mục nào chưa có trang thì để ready: false (hiện mờ, chưa bấm được)
const MENU = [
  {
    items: [
      { to: '/admin', label: 'Tổng quan', icon: LayoutDashboard, ready: true, end: true },
      { to: '/admin/statistics', label: 'Thống kê', icon: BarChart3, ready: true },
      { to: '/admin/behavior', label: 'Hành vi người dùng', icon: MousePointerClick, ready: true },
    ],
  },
  {
    title: 'Bán hàng',
    items: [
      { to: '/admin/orders', label: 'Đơn hàng', icon: ShoppingBag, ready: true },
      { to: '/admin/shipping', label: 'Giao hàng', icon: Truck, ready: true },
      { to: '/admin/payments', label: 'Thanh toán', icon: CreditCard, ready: true },
      { to: '/admin/receipts', label: 'Hóa đơn', icon: FileText, ready: true },
    ],
  },
  {
    title: 'Danh mục hàng',
    items: [
      { to: '/admin/products', label: 'Sản phẩm', icon: Package, ready: true },
      { to: '/admin/categories', label: 'Danh mục', icon: FolderTree, ready: true },
      { to: '/admin/brands', label: 'Thương hiệu', icon: Tag, ready: true },
      { to: '/admin/reviews', label: 'Đánh giá', icon: MessageSquareText, ready: true },
    ],
  },
  {
    title: 'Hệ thống',
    items: [
      { to: '/admin/users', label: 'Tài khoản', icon: Users, ready: true },
      { to: '/admin/audit-logs', label: 'Nhật ký hệ thống', icon: ScrollText, ready: true },
    ],
  },
];

const TITLES = Object.fromEntries(
    MENU.flatMap((g) => g.items).filter((i) => i.to !== '/admin').map((i) => [i.to, i.label])
);

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const name = user?.fullName || user?.email || '';
  const section = Object.keys(TITLES).find((p) => pathname.startsWith(p));

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const sidebar = (
      <nav className="flex h-full flex-col gap-5 overflow-y-auto px-3 py-5">
        <div className="flex items-center justify-between px-2">
          <Logo />
          <button type="button" className="lg:hidden" aria-label="Đóng menu" onClick={() => setOpen(false)}>
            <X size={20} />
          </button>
        </div>
        {MENU.map((group, gi) => (
            <div key={gi}>
              {group.title && (
                  <p className="mb-1.5 px-3 text-xs font-semibold uppercase tracking-wide text-gray-500">{group.title}</p>
              )}
              <ul className="space-y-0.5">
                {group.items.map(({ to, label, icon: Icon, ready, end }) => (
                    <li key={to}>
                      {ready ? (
                          <NavLink
                              to={to}
                              end={end}
                              onClick={() => setOpen(false)}
                              className={({ isActive }) =>
                                  `flex items-center gap-3 rounded-lg px-3 py-2 text-sm ${
                                      isActive ? 'bg-green-50 font-medium text-green-700' : 'text-gray-700 hover:bg-gray-50'
                                  }`
                              }
                          >
                            <Icon size={18} strokeWidth={1.5} />
                            {label}
                          </NavLink>
                      ) : (
                          <span
                              title="Sắp có"
                              className="flex cursor-not-allowed items-center gap-3 rounded-lg px-3 py-2 text-sm text-gray-400"
                          >
                    <Icon size={18} strokeWidth={1.5} />
                            {label}
                  </span>
                      )}
                    </li>
                ))}
              </ul>
            </div>
        ))}
        <button
            type="button"
            onClick={handleLogout}
            className="mt-auto flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-red-600 hover:bg-red-50"
        >
          <LogOut size={18} strokeWidth={1.5} />
          Đăng xuất
        </button>
      </nav>
  );

  return (
      <div className="min-h-screen bg-gray-50 lg:pl-60">
        {/* Sidebar cố định trên màn lớn, trượt ra trên màn nhỏ */}
        <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 border-r border-gray-200 bg-white lg:block">{sidebar}</aside>
        {open && (
            <div className="fixed inset-0 z-50 bg-gray-900/40 lg:hidden" onClick={() => setOpen(false)}>
              <aside className="h-full w-64 bg-white" onClick={(e) => e.stopPropagation()}>
                {sidebar}
              </aside>
            </div>
        )}

        <header className="no-print sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-gray-200 bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button type="button" className="lg:hidden" aria-label="Mở menu" onClick={() => setOpen(true)}>
              <Menu size={22} />
            </button>
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm text-gray-500">
              <Link to="/admin" className="hover:text-green-700">Quản trị</Link>
              {section && (
                  <>
                    <ChevronRight size={14} />
                    <span className="text-gray-900">{TITLES[section]}</span>
                  </>
              )}
            </nav>
          </div>
          <div className="flex items-center gap-3">
          <span className="flex size-9 items-center justify-center rounded-full bg-green-100 text-sm font-semibold text-green-700">
            {getInitials(name)}
          </span>
            <div className="hidden text-sm sm:block">
              <p className="font-medium text-gray-900">{user?.fullName || user?.email}</p>
              <p className="text-xs text-gray-500">Quản trị viên · Manager</p>
            </div>
          </div>
        </header>

        <main className="px-4 py-6 sm:px-6">
          <Outlet />
        </main>
      </div>
  );
}