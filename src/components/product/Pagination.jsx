import { ChevronLeft, ChevronRight } from 'lucide-react';

function pageList(page, total) {
  if (total <= 6) return Array.from({ length: total }, (_, i) => i + 1);
  const keep = [...new Set([1, 2, 3, total, page - 1, page, page + 1].filter((n) => n >= 1 && n <= total))].sort((a, b) => a - b);
  return keep.flatMap((n, i) => (i > 0 && n - keep[i - 1] > 1 ? ['gap' + n, n] : [n]));
}

export default function Pagination({ page, totalPages, total, size, onChange }) {
  if (totalPages <= 0) return null;
  const from = (page - 1) * size + 1;
  const to = Math.min(page * size, total);
  const btn = 'flex h-9 min-w-9 items-center justify-center rounded-lg border border-gray-200 px-2 text-sm hover:border-green-600 disabled:cursor-not-allowed disabled:opacity-40';
  return (
    <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-gray-200 pt-5">
      <p className="text-sm text-gray-600">Hiển thị {from}–{to} trong {total} sản phẩm</p>
      <nav className="flex items-center gap-2" aria-label="Phân trang">
        <button type="button" className={btn} disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label="Trang trước"><ChevronLeft size={16} /></button>
        {pageList(page, totalPages).map((n) =>
          typeof n === 'string' ? (
            <span key={n} className="px-1 text-gray-400">…</span>
          ) : (
            <button key={n} type="button" onClick={() => onChange(n)} aria-current={n === page ? 'page' : undefined}
              className={`${btn} ${n === page ? 'border-green-600 bg-green-600 font-semibold text-white hover:bg-green-600' : ''}`}>{n}</button>
          )
        )}
        <button type="button" className={btn} disabled={page >= totalPages} onClick={() => onChange(page + 1)} aria-label="Trang sau"><ChevronRight size={16} /></button>
      </nav>
    </div>
  );
}
