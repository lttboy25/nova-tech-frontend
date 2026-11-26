import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, LayoutGrid } from 'lucide-react';
import { useClickOutside } from '../hooks/useClickOutside';
import { useAuth } from '../hooks/useAuth';
import { isManagerUser, listCategories } from '../service/categoryService';

// Danh mục lấy từ GET /categories (công khai). BE tự lọc theo vai trò:
//  - khách / CUSTOMER: chỉ danh mục ACTIVE
//  - MANAGER: cả ACTIVE và INACTIVE (danh mục đang ẩn có nhãn "Đang ẩn")
// compact = chỉ hiện icon (mobile/tablet); className điều khiển ẩn/hiện theo breakpoint
export default function CategoryMenu({ compact = false, className = '' }) {
  const { user } = useAuth();
  const manager = isManagerUser(user);
  const [open, setOpen] = useState(false);
  const [state, setState] = useState({ loading: true, error: false, items: [] });
  const [reloadKey, setReloadKey] = useState(0);
  const ref = useRef(null);
  const close = useCallback(() => setOpen(false), []);
  useClickOutside(ref, close);

  // Tải mỗi lần mở menu để luôn thấy danh mục mới nhất (và đổi theo vai trò khi đăng nhập/đăng xuất)
  useEffect(() => {
    if (!open) return undefined;
    let cancelled = false;
    setState((s) => ({ ...s, loading: true, error: false }));
    listCategories()
      .then((all) => {
        if (cancelled) return;
        // BE đã lọc; lọc thêm ở FE để chắc chắn người không phải MANAGER không bao giờ thấy danh mục ẩn
        const items = all.filter((c) => c.id && (manager || c.status === 'ACTIVE'));
        setState({ loading: false, error: false, items });
      })
      .catch(() => !cancelled && setState({ loading: false, error: true, items: [] }));
    return () => { cancelled = true; };
  }, [open, manager, reloadKey]);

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
        <ul className="absolute left-0 top-12 z-50 max-h-[70vh] w-56 overflow-y-auto rounded-xl border border-gray-200 bg-white p-1.5 shadow-pop">
          {state.loading && state.items.length === 0 &&
            [0, 1, 2, 3].map((i) => (
              <li key={i} className="px-3 py-3"><div className="h-4 animate-pulse rounded bg-gray-100" /></li>
            ))}

          {state.error && (
            <li className="px-3 py-2.5 text-sm text-gray-600">
              Không tải được danh mục.{' '}
              <button type="button" onClick={() => setReloadKey((n) => n + 1)} className="font-medium text-green-700 hover:text-green-800">Thử lại</button>
            </li>
          )}

          {!state.loading && !state.error && state.items.length === 0 && (
            <li className="px-3 py-2.5 text-sm text-gray-600">Chưa có danh mục nào.</li>
          )}

          {!state.error && state.items.map((c) => (
            <li key={c.id}>
              <Link
                to={`/categories/${c.id}`}
                onClick={close}
                className="flex items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-sm text-gray-900 hover:bg-green-50 hover:text-green-700"
              >
                <span className="truncate">{c.name}</span>
                {c.status !== 'ACTIVE' && (
                  <span className="shrink-0 rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-600">Đang ẩn</span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}