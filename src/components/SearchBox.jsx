import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock, ImageOff, Loader2, Search, X } from 'lucide-react';
import { listProducts } from '../service/productApi';
import { formatPrice } from '../utils/product.js';

const RECENT_KEY = 'nova_recent_searches';
const MAX_RECENT = 6;
const MAX_SUGGEST = 6;

const readRecent = () => {
  try { return JSON.parse(localStorage.getItem(RECENT_KEY)) ?? []; } catch { return []; }
};
const writeRecent = (list) => {
  try { localStorage.setItem(RECENT_KEY, JSON.stringify(list)); } catch { /* bỏ qua */ }
};
export const addRecentSearch = (q) => {
  const kw = q.trim();
  if (!kw) return;
  writeRecent([kw, ...readRecent().filter((x) => x.toLowerCase() !== kw.toLowerCase())].slice(0, MAX_RECENT));
};

// Tô đậm phần khớp với từ khóa (giống gợi ý của thanh địa chỉ trình duyệt)
function Highlight({ text, query }) {
  const q = query.trim().toLowerCase();
  const i = q ? text.toLowerCase().indexOf(q) : -1;
  if (i < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <b className="font-semibold text-gray-900">{text.slice(i, i + q.length)}</b>
      {text.slice(i + q.length)}
    </>
  );
}

/**
 * Ô tìm kiếm có dropdown gợi ý:
 *  - Ô trống: hiện lịch sử tìm kiếm gần đây (xoá được từng mục)
 *  - Đang gõ: dòng "Tìm kiếm <từ khóa>" + tối đa 6 sản phẩm khớp (ảnh, tên tô đậm phần khớp, giá)
 *  - Bàn phím: ↑/↓ chọn, Enter mở, Esc đóng
 */
export default function SearchBox({ className = '', value, onChange, onSearch }) {
  const navigate = useNavigate();
  const inputRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [recent, setRecent] = useState(readRecent);
  const kw = value.trim();

  // Gọi API gợi ý (debounce 250ms, ngắn hơn debounce lọc trang để dropdown phản hồi nhanh)
  useEffect(() => {
    if (!open || !kw) { setProducts([]); setLoading(false); return undefined; }
    let cancelled = false;
    setLoading(true);
    const t = setTimeout(() => {
      listProducts({ keyword: kw, size: MAX_SUGGEST })
        .then((r) => !cancelled && setProducts(r.items))
        .catch(() => !cancelled && setProducts([]))
        .finally(() => !cancelled && setLoading(false));
    }, 250);
    return () => { cancelled = true; clearTimeout(t); };
  }, [kw, open]);

  useEffect(() => { setActive(-1); }, [kw, open]);

  // Danh sách dòng hiển thị (dùng chung cho render và điều hướng bàn phím)
  const rows = kw
    ? [{ type: 'search', q: kw }, ...products.map((p) => ({ type: 'product', p }))]
    : recent.map((q) => ({ type: 'recent', q }));

  const close = () => { setOpen(false); inputRef.current?.blur(); };

  const runSearch = (q) => {
    addRecentSearch(q);
    setRecent(readRecent());
    close();
    onSearch(q);
  };

  const pick = (row) => {
    if (row.type === 'product') {
      if (kw) { addRecentSearch(kw); setRecent(readRecent()); }
      close();
      navigate(`/products/${row.p.id}`);
    } else {
      if (row.type === 'recent') onChange(row.q);
      runSearch(row.q);
    }
  };

  const removeRecent = (q) => {
    const next = recent.filter((x) => x !== q);
    writeRecent(next);
    setRecent(next);
  };

  const onKeyDown = (e) => {
    if (e.key === 'Escape') { close(); return; }
    if (!open || !rows.length) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((i) => (i + 1) % rows.length); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((i) => (i <= 0 ? rows.length - 1 : i - 1)); }
    else if (e.key === 'Enter' && active >= 0) { e.preventDefault(); pick(rows[active]); }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (kw) runSearch(kw);
  };

  const showDropdown = open && (rows.length > 0 || (kw && loading));

  return (
    <form onSubmit={handleSubmit} role="search" className={`relative ${className}`}>
      <Search size={18} strokeWidth={1.5} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
      <input
        ref={inputRef}
        type="search"
        value={value}
        onChange={(e) => { onChange(e.target.value); setOpen(true); }}
        onFocus={() => { setRecent(readRecent()); setOpen(true); }}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
        placeholder="Tìm laptop, chuột, bàn phím…"
        aria-label="Tìm kiếm sản phẩm"
        aria-expanded={showDropdown}
        aria-controls="search-suggestions"
        aria-autocomplete="list"
        role="combobox"
        autoComplete="off"
        // text-base trên mobile: tránh iOS Safari tự phóng to khi focus (<16px)
        className="h-10 w-full rounded-lg border border-gray-300 bg-white pl-10 pr-3 text-base placeholder:text-gray-400 focus:border-green-600 focus:outline-none focus:ring-2 focus:ring-green-500/25 sm:text-sm"
      />

      {showDropdown && (
        <ul
          id="search-suggestions"
          role="listbox"
          // preventDefault ở mousedown: giữ focus input để click vào gợi ý không bị onBlur đóng dropdown trước
          onMouseDown={(e) => e.preventDefault()}
          className="absolute left-0 right-0 top-full z-50 mt-1.5 max-h-[70vh] overflow-y-auto rounded-xl border border-gray-200 bg-white py-1.5 shadow-lg"
        >
          {!kw && (
            <li className="px-4 pb-1 pt-1.5 text-xs font-medium uppercase tracking-wide text-gray-400">Tìm kiếm gần đây</li>
          )}

          {rows.map((row, i) => {
            const isActive = i === active;
            const base = `group flex cursor-pointer items-center gap-3 px-4 py-2 text-sm ${isActive ? 'bg-gray-100' : 'hover:bg-gray-50'}`;

            if (row.type === 'product') {
              const { p } = row;
              return (
                <li key={`p-${p.id}`} role="option" aria-selected={isActive} className={base}
                  onMouseEnter={() => setActive(i)} onClick={() => pick(row)}>
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-md border border-gray-100 bg-gray-50">
                    {p.image
                      ? <img src={p.image} alt="" className="h-full w-full object-contain" loading="lazy" />
                      : <ImageOff size={16} className="text-gray-300" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-gray-700"><Highlight text={p.name} query={kw} /></span>
                    {(p.brand || p.category) && (
                      <span className="block truncate text-xs text-gray-400">{[p.brand, p.category].filter(Boolean).join(' · ')}</span>
                    )}
                  </span>
                  <span className="shrink-0 text-sm font-semibold text-green-700">{formatPrice(p.price)}</span>
                </li>
              );
            }

            const Icon = row.type === 'recent' ? Clock : Search;
            return (
              <li key={`${row.type}-${row.q}`} role="option" aria-selected={isActive} className={base}
                onMouseEnter={() => setActive(i)} onClick={() => pick(row)}>
                <Icon size={16} strokeWidth={1.5} className="shrink-0 text-gray-400" />
                <span className="min-w-0 flex-1 truncate text-gray-700">
                  {row.type === 'search'
                    ? <><b className="font-semibold text-gray-900">{row.q}</b><span className="text-gray-400"> – Tìm kiếm sản phẩm</span></>
                    : row.q}
                </span>
                {row.type === 'recent' && (
                  <button type="button" aria-label={`Xoá "${row.q}" khỏi lịch sử`}
                    onClick={(e) => { e.stopPropagation(); removeRecent(row.q); }}
                    className={`rounded-full p-1 text-gray-400 hover:bg-gray-200 hover:text-gray-700 ${isActive ? 'visible' : 'invisible group-hover:visible'}`}>
                    <X size={14} />
                  </button>
                )}
              </li>
            );
          })}

          {kw && loading && products.length === 0 && (
            <li className="flex items-center gap-2 px-4 py-2.5 text-sm text-gray-400">
              <Loader2 size={16} className="animate-spin" /> Đang tìm sản phẩm…
            </li>
          )}
        </ul>
      )}
    </form>
  );
}
