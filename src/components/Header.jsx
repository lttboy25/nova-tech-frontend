import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, ShoppingCart, Zap } from 'lucide-react';
import Logo from './Logo';
import Button from './Button';
import CategoryMenu from './CategoryMenu';
import UserMenu from './UserMenu';
import { useAuth } from '../hooks/useAuth';
import { track } from '../utils/tracker';

export default function Header() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [keyword, setKeyword] = useState('');
  const cartCount = 0; // TODO: lấy từ CartContext / GET /cart khi làm trang giỏ hàng

  const handleSearch = (e) => {
    e.preventDefault();
    const q = keyword.trim();
    if (q) {
      track('SEARCH', {query: q})
      navigate(`/search?q=${encodeURIComponent(q)}`);
    
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-gray-200 bg-white">
      <div className="mx-auto flex h-[72px] max-w-container items-center gap-3 px-6">
        <Logo className="mr-1 shrink-0" />
        <CategoryMenu />

        <form onSubmit={handleSearch} className="relative hidden flex-1 md:block">
          <Search size={18} strokeWidth={1.5} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="search"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Tìm laptop, chuột, bàn phím…"
            className="h-10 w-full rounded-lg border border-gray-300 bg-white pl-10 pr-3 text-sm placeholder:text-gray-400 focus:border-green-600 focus:outline-none focus:ring-2 focus:ring-green-500/25"
          />
        </form>
        <div className="flex-1 md:hidden" />

        <Link
            to="/ai-advisor"
            className="hidden h-10 items-center gap-2 rounded-lg border border-green-600 px-4 text-sm font-medium text-green-700 hover:bg-green-50 sm:inline-flex"
        >
          <Zap size={18} strokeWidth={1.5} />
          Tư vấn AI
        </Link>

        <Link to="/cart" aria-label="Giỏ hàng" className="relative flex h-10 w-10 items-center justify-center rounded-lg text-gray-900 hover:bg-gray-50">
          <ShoppingCart size={22} strokeWidth={1.5} />
          {cartCount > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-green-600 px-1 text-[11px] font-semibold text-white">
              {cartCount}
            </span>
          )}
        </Link>

        {loading ? (
          <div className="h-9 w-24 animate-pulse rounded-lg bg-gray-100" />
        ) : user ? (
          <UserMenu />
        ) : (
          <div className="flex items-center gap-2">
            <Button as={Link} to="/login" variant="ghost">Đăng nhập</Button>
            <Button as={Link} to="/register" className="hidden sm:inline-flex">Đăng ký</Button>
          </div>
        )}
      </div>
    </header>
  );
}
