import { useCallback, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, LayoutGrid } from 'lucide-react';
import { useClickOutside } from '../hooks/useClickOutside';

// Dữ liệu tạm theo bộ thiết kế – sau này thay bằng GET /categories
const CATEGORIES = [
  'Laptop',
  'PC & Máy tính bộ',
  'Màn hình',
  'Chuột',
  'Bàn phím',
  'Tai nghe',
  'Linh kiện',
  'Phụ kiện',
];

// compact = chỉ hiện icon (mobile/tablet); className điều khiển ẩn/hiện theo breakpoint
export default function CategoryMenu({ compact = false, className = '' }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const close = useCallback(() => setOpen(false), []);
  useClickOutside(ref, close);

  return (
    <div ref={ref} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label="Danh mục"
        className={`inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white text-sm font-medium text-gray-900 hover:bg-gray-50 ${
          compact ? 'w-10' : 'px-4'
        }`}
      >
        <LayoutGrid size={18} strokeWidth={1.5} />
        {!compact && (
          <>
            Danh mục
            <ChevronDown size={16} strokeWidth={1.5} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
          </>
        )}
      </button>
      {open && (
        <ul className="absolute left-0 top-12 z-50 w-56 rounded-xl border border-gray-200 bg-white p-1.5 shadow-pop">
          {CATEGORIES.map((name) => (
            <li key={name}>
              <Link
                to="/products"
                onClick={close}
                className="block rounded-lg px-3 py-2.5 text-sm text-gray-900 hover:bg-green-50 hover:text-green-700"
              >
                {name}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
