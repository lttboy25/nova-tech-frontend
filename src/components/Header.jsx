import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Search, ShoppingCart, User, Zap } from 'lucide-react';
import Logo from './Logo';
import Button from './Button';
import CategoryMenu from './CategoryMenu';
import UserMenu from './UserMenu';
import { useAuth } from '../hooks/useAuth';
import { track } from '../utils/tracker';
import { CART_EVENT, addProductToCart, getCart } from '../service/cartService';
import { guestCartCount, mergeGuestCart } from '../utils/guestCart';
import { useToast } from '../context/ToastContext';

// Ô tìm kiếm dùng chung cho desktop (cùng hàng) và mobile (hàng riêng bên dưới)
function SearchForm({ className = '', value, onChange, onSubmit }) {
  return (
    <form onSubmit={onSubmit} role="search" className={`relative ${className}`}>
      <Search size={18} strokeWidth={1.5} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
      <input
        type="search"
        value={value}
        onChange={onChange}
        placeholder="Tìm laptop, chuột, bàn phím…"
        aria-label="Tìm kiếm sản phẩm"
        // text-base trên mobile: tránh iOS Safari tự phóng to khi focus (<16px)
        className="h-10 w-full rounded-lg border border-gray-300 bg-white pl-10 pr-3 text-base placeholder:text-gray-400 focus:border-green-600 focus:outline-none focus:ring-2 focus:ring-green-500/25 sm:text-sm"
      />
    </form>
  );
}

export default function Header() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [keyword, setKeyword] = useState('');
  const location = useLocation();
  const [cartCount, setCartCount] = useState(0);
  const toast = useToast();

  // Vừa đăng nhập (khách hàng) mà còn giỏ tạm của khách -> gộp vào giỏ tài khoản
  useEffect(() => {
    if (!user || String(user.role ?? '').replace(/^ROLE_/, '').toUpperCase() === 'MANAGER') return;
    if (guestCartCount() === 0) return;
    mergeGuestCart(addProductToCart).then(({ added, skipped }) => {
      if (added > 0) toast.success('Đã chuyển giỏ hàng vào tài khoản', `${added} sản phẩm đã được thêm vào giỏ hàng của bạn.`);
      if (skipped.length) toast.error('Một số sản phẩm không thêm được', `${skipped.join(', ')} (hết hàng hoặc vượt tồn kho).`);
    });
  }, [user, toast]);

  // Số sản phẩm trong giỏ (tổng số lượng): tải khi đăng nhập / đổi trang, và khi giỏ thay đổi (CART_EVENT)
  useEffect(() => {
    if (!user) {
      // Khách chưa đăng nhập: đếm giỏ tạm trong sessionStorage
      const refreshGuest = () => setCartCount(guestCartCount());
      refreshGuest();
      window.addEventListener(CART_EVENT, refreshGuest);
      return () => window.removeEventListener(CART_EVENT, refreshGuest);
    }
    let cancelled = false;
    const refresh = () =>
      getCart()
        .then((cart) => {
          if (cancelled) return;
          const items = cart?.items ?? [];
          setCartCount(items.reduce((n, it) => n + Number(it.quantity ?? 1), 0));
        })
        .catch(() => {});
    refresh();
    window.addEventListener(CART_EVENT, refresh);
    return () => { cancelled = true; window.removeEventListener(CART_EVENT, refresh); };
  }, [user, location.pathname]);

  const handleSearch = (e) => {
    e.preventDefault();
    const q = keyword.trim();
    if (q) {
      track('SEARCH', { query: q });
      navigate(`/search?q=${encodeURIComponent(q)}`);
    }
  };

  const search = { value: keyword, onChange: (e) => setKeyword(e.target.value), onSubmit: handleSearch };

  return (
    <header className="sticky top-0 z-40 border-b border-gray-200 bg-white">
      <div className="mx-auto flex h-14 max-w-container items-center gap-2 px-4 sm:h-[72px] sm:gap-3 sm:px-6">
        {/* Mobile/tablet: nút danh mục (icon) đứng trước logo; desktop: nút đầy đủ sau logo */}
        <CategoryMenu compact className="lg:hidden" />
        <Logo className="shrink-0 lg:mr-1" />
        <CategoryMenu className="hidden lg:block" />

        <SearchForm className="hidden flex-1 md:block" {...search} />
        <div className="flex-1 md:hidden" />

        <Link
          to="/ai-advisor"
          aria-label="Tư vấn AI"
          className="hidden h-10 w-10 shrink-0 items-center justify-center gap-2 rounded-lg border border-green-600 text-sm font-medium text-green-700 hover:bg-green-50 min-[360px]:inline-flex sm:w-auto sm:px-4"
        >
          <Zap size={18} strokeWidth={1.5} />
          <span className="hidden sm:inline">Tư vấn AI</span>
        </Link>

        <Link
          to="/cart"
          aria-label={cartCount > 0 ? `Giỏ hàng (${cartCount} sản phẩm)` : 'Giỏ hàng'}
          className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-gray-900 hover:bg-gray-50"
        >
          <ShoppingCart size={22} strokeWidth={1.5} />
          {cartCount > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-green-600 px-1 text-[11px] font-semibold text-white">
              {cartCount}
            </span>
          )}
        </Link>

        {loading ? (
          <div className="h-9 w-9 animate-pulse rounded-full bg-gray-100 sm:w-24 sm:rounded-lg" />
        ) : user ? (
          <UserMenu />
        ) : (
          <>
            {/* Mobile: chỉ icon để vừa hàng; từ sm trở lên: nút chữ như thiết kế web */}
            <Link
              to="/login"
              aria-label="Đăng nhập"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-gray-300 text-gray-900 hover:bg-gray-50 sm:hidden"
            >
              <User size={20} strokeWidth={1.5} />
            </Link>
            <div className="hidden items-center gap-2 sm:flex">
              <Button as={Link} to="/login" variant="ghost">Đăng nhập</Button>
              <Button as={Link} to="/register">Đăng ký</Button>
            </div>
          </>
        )}
      </div>

      {/* Mobile: ô tìm kiếm nằm hàng riêng, rộng full như mockup */}
      <div className="px-4 pb-3 md:hidden">
        <SearchForm {...search} />
      </div>
    </header>
  );
}
