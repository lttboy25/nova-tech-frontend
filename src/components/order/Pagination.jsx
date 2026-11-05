import { ChevronLeft, ChevronRight } from "lucide-react";

// Trang 1, 2, ... trang cuối; page tính từ 0 giống Spring Pageable
function pageNumbers(page, totalPages) {
  if (totalPages <= 7) return [...Array(totalPages).keys()];
  const pages = new Set([0, totalPages - 1, page - 1, page, page + 1]);
  const sorted = [...pages].filter((p) => p >= 0 && p < totalPages).sort((a, b) => a - b);
  const result = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) result.push("…" + p);
    result.push(p);
  });
  return result;
}

export default function Pagination({ page, size, totalElements, totalPages, onChange, unit = "đơn hàng", sizeOptions, onSizeChange }) {
  if (!totalElements) return null;
  const from = page * size + 1;
  const to = Math.min((page + 1) * size, totalElements);

  const btn =
    "flex size-9 items-center justify-center rounded-lg border text-sm transition disabled:cursor-not-allowed disabled:opacity-40";

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 pt-4 text-sm text-gray-600">
      <span>
        Hiển thị {from}–{to} trong {totalElements} {unit}
      </span>
      {sizeOptions && onSizeChange && (
        <label className="flex items-center gap-2">
          Số dòng/trang
          <select
            value={size}
            onChange={(e) => onSizeChange(Number(e.target.value))}
            className="h-9 rounded-lg border border-gray-300 bg-white px-2 text-sm text-gray-900 focus:border-green-600 focus:outline-none focus:ring-2 focus:ring-green-500/25"
          >
            {sizeOptions.map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </label>
      )}
      {totalPages > 1 && (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-label="Trang trước"
            disabled={page === 0}
            onClick={() => onChange(page - 1)}
            className={`${btn} border-gray-300 bg-white hover:bg-gray-50`}
          >
            <ChevronLeft size={16} />
          </button>
          {pageNumbers(page, totalPages).map((p) =>
            typeof p === "string" ? (
              <span key={p} className="px-1 text-gray-400">…</span>
            ) : (
              <button
                key={p}
                type="button"
                onClick={() => onChange(p)}
                aria-current={p === page ? "page" : undefined}
                className={`${btn} ${
                  p === page
                    ? "border-green-600 bg-green-600 font-semibold text-white"
                    : "border-gray-300 bg-white hover:bg-gray-50"
                }`}
              >
                {p + 1}
              </button>
            ),
          )}
          <button
            type="button"
            aria-label="Trang sau"
            disabled={page >= totalPages - 1}
            onClick={() => onChange(page + 1)}
            className={`${btn} border-gray-300 bg-white hover:bg-gray-50`}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
