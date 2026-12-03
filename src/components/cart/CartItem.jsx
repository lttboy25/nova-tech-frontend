import { Link } from "react-router-dom";
import { Minus, Plus, Trash2, AlertTriangle } from "lucide-react";

const formatCurrency = (value) =>
    Number(value ?? 0).toLocaleString("vi-VN") + "đ";

export default function CartItem({
                                   item,
                                   selected,
                                   busy,
                                   onToggle,
                                   onQuantityChange,
                                   onRemove,
                                 }) {
  return (
      <article className="grid grid-cols-[20px_76px_minmax(0,1fr)] gap-3 rounded-xl border border-[#e2e6eb] bg-white p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] sm:grid-cols-[20px_90px_minmax(0,1fr)] sm:gap-4 sm:p-4">
        <div className="pt-1">
          <input
              type="checkbox"
              checked={selected}
              onChange={onToggle}
              disabled={busy}
              aria-label={`Chọn ${item.name}`}
              className="size-[17px] cursor-pointer accent-[#16a34a]"
          />
        </div>

        {/* Bấm ảnh hoặc tên sản phẩm -> trang chi tiết sản phẩm */}
        <Link
            to={`/products/${item.productId}`}
            title={`Xem chi tiết ${item.name}`}
            className="flex size-[76px] items-center justify-center overflow-hidden rounded-xl bg-[#f7f8fa] transition hover:ring-2 hover:ring-[#16a34a]/40 sm:size-[90px]"
        >
          {item.imageUrl ? (
              <img
                  src={item.imageUrl}
                  alt={item.name}
                  loading="lazy"
                  className="size-full object-contain p-1"
                  onError={(event) => {
                    event.currentTarget.style.display = "none";
                  }}
              />
          ) : (
              <span className="text-xs text-gray-400">No image</span>
          )}
        </Link>

        <div className="min-w-0">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              {item.brand && (
                  <p className="mb-0.5 text-xs text-[#64748b]">{item.brand}</p>
              )}

              <h2 className="text-sm font-semibold leading-5 text-[#111827] sm:text-[15px]">
                <Link to={`/products/${item.productId}`} className="hover:text-[#15803d] hover:underline">
                  {item.name}
                </Link>
              </h2>

              {item.variantName && (
                  <p className="mt-1 inline-flex rounded-md bg-[#f1f5f9] px-2 py-0.5 text-xs font-medium text-[#475569]">
                    Phân loại: {item.variantName}
                  </p>
              )}

              {item.description && (
                  <p className="mt-0.5 text-xs leading-4 text-[#64748b]">
                    {item.description}
                  </p>
              )}

              <p className="mt-1 text-sm text-[#475569]">
                {formatCurrency(item.unitPrice)}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-1 rounded-lg border border-[#d5dae2]">
              <button
                  type="button"
                  onClick={() => onQuantityChange(-1)}
                  disabled={busy || item.quantity <= 1}
                  aria-label="Giảm số lượng"
                  className="flex size-8 items-center justify-center text-[#334155] hover:bg-gray-50 disabled:opacity-40"
              >
                <Minus size={14} />
              </button>

              <span className="min-w-5 text-center text-sm font-medium">
              {item.quantity}
            </span>

              <button
                  type="button"
                  onClick={() => onQuantityChange(1)}
                  disabled={busy}
                  aria-label="Tăng số lượng"
                  className="flex size-8 items-center justify-center text-[#334155] hover:bg-gray-50 disabled:opacity-40"
              >
                <Plus size={14} />
              </button>
            </div>
          </div>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            {item.stock != null && item.stock <= 3 ? (
                <p className="flex items-center gap-1 rounded-md border border-amber-300 bg-amber-50 px-2 py-1 text-[11px] text-amber-800">
                  <AlertTriangle size={12} />
                  Chỉ còn {item.stock} sản phẩm trong kho
                </p>
            ) : (
                <span />
            )}

            <div className="ml-auto flex items-center gap-3">
            <span className="text-sm font-semibold text-[#15803d] sm:text-base">
              {formatCurrency(Number(item.unitPrice) * item.quantity)}
            </span>

              <button
                  type="button"
                  onClick={onRemove}
                  disabled={busy}
                  title="Xóa sản phẩm"
                  aria-label={`Xóa ${item.name}`}
                  className="flex size-7 items-center justify-center rounded-md text-[#8792a2] hover:bg-red-50 hover:text-red-600 disabled:opacity-40"
              >
                <Trash2 size={16} />
              </button>
            </div>
          </div>

          {busy && (
              <p className="mt-1 text-right text-xs text-gray-400">
                Đang cập nhật...
              </p>
          )}
        </div>
      </article>
  );
}