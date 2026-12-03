import { useEffect, useRef } from "react";
import { Trash2, X } from "lucide-react";

const formatCurrency = (value) => Number(value ?? 0).toLocaleString("vi-VN") + "đ";

/**
 * Hộp xác nhận xóa sản phẩm khỏi giỏ (thay cho window.confirm).
 * - item: xóa 1 sản phẩm; items: xóa nhiều sản phẩm đã chọn (hiện tối đa 3, còn lại ghi "và N sản phẩm khác")
 * - Hiện ảnh, tên, số lượng, thành tiền của sản phẩm sắp xóa
 * - Esc / bấm nền / nút X / "Giữ lại" để đóng; đang xóa thì khóa đóng
 * - Khóa cuộn trang khi mở, focus sẵn nút "Giữ lại" (tránh xóa nhầm khi bấm Enter)
 */
export default function RemoveCartItemModal({ item, items, loading = false, onConfirm, onClose }) {
  const cancelRef = useRef(null);
  const list = items?.length ? items : item ? [item] : [];
  const open = list.length > 0;
  const many = list.length > 1;

  useEffect(() => {
    if (!open) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const prevFocus = document.activeElement;
    cancelRef.current?.focus();
    const onKey = (e) => {
      if (e.key === "Escape" && !loading) onClose?.();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
      prevFocus?.focus?.();
    };
  }, [open, loading, onClose]);

  if (!open) return null;

  const lineTotal = (i) => Number(i.unitPrice ?? 0) * Number(i.quantity ?? 1);
  const total = list.reduce((n, i) => n + lineTotal(i), 0);
  const shown = list.slice(0, 3);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-[#0f172a]/50 p-0 backdrop-blur-[2px] animate-[cartFade_.15s_ease-out] sm:items-center sm:p-4"
      onClick={loading ? undefined : onClose}
    >
      <style>{`
        @keyframes cartFade { from { opacity: 0 } to { opacity: 1 } }
        @keyframes cartPop { from { opacity: 0; transform: translateY(12px) scale(.98) } to { opacity: 1; transform: none } }
      `}</style>
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="remove-cart-title"
        aria-describedby="remove-cart-desc"
        className="relative w-full max-w-[440px] rounded-t-2xl bg-white p-6 shadow-[0_20px_50px_rgba(15,23,42,0.25)] animate-[cartPop_.18s_ease-out] sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          disabled={loading}
          aria-label="Đóng"
          className="absolute right-3 top-3 flex size-9 items-center justify-center rounded-full text-[#64748b] transition hover:bg-[#f1f5f9] hover:text-[#111827] disabled:opacity-40"
        >
          <X size={18} />
        </button>

        <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-red-50 text-red-600">
          <Trash2 size={22} strokeWidth={1.75} />
        </span>
        <h2 id="remove-cart-title" className="mt-4 text-center text-lg font-semibold text-[#111827]">
          {many ? `Xóa ${list.length} sản phẩm đã chọn?` : "Xóa sản phẩm khỏi giỏ hàng?"}
        </h2>
        <p id="remove-cart-desc" className="mt-1 text-center text-sm text-[#64748b]">
          {many ? "Các sản phẩm này" : "Sản phẩm"} sẽ bị xóa khỏi giỏ. Bạn có thể thêm lại bất cứ lúc nào.
        </p>

        {/* Sản phẩm sắp xóa */}
        <div className="mt-5 flex flex-col gap-2 rounded-xl border border-[#e2e6eb] bg-[#f8fafc] p-3">
          {shown.map((i) => (
            <div key={i.cartItemId ?? i.productId} className="flex items-center gap-3">
              <div className={`flex shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white ${many ? "size-12" : "size-16"}`}>
                {i.imageUrl ? (
                  <img src={i.imageUrl} alt="" className="size-full object-contain p-1" />
                ) : (
                  <Trash2 size={20} className="text-[#cbd5e1]" aria-hidden="true" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className={`text-sm font-medium text-[#111827] ${many ? "truncate" : "line-clamp-2"}`}>{i.name}</p>
                {i.variantName && <p className="text-xs text-[#64748b]">Phân loại: {i.variantName}</p>}
                <p className="mt-0.5 text-xs text-[#64748b]">
                  Số lượng: {i.quantity} · <span className="font-semibold text-[#15803d]">{formatCurrency(lineTotal(i))}</span>
                </p>
              </div>
            </div>
          ))}
          {list.length > shown.length && (
            <p className="text-xs text-[#64748b]">và {list.length - shown.length} sản phẩm khác</p>
          )}
          {many && (
            <p className="flex justify-between border-t border-[#e2e6eb] pt-2 text-sm">
              <span className="text-[#64748b]">Tổng</span>
              <span className="font-semibold text-[#15803d]">{formatCurrency(total)}</span>
            </p>
          )}
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3">
          <button
            ref={cancelRef}
            type="button"
            onClick={onClose}
            disabled={loading}
            className="h-11 rounded-xl border border-[#d5dae2] bg-white text-sm font-semibold text-[#111827] transition hover:bg-[#f8fafc] focus:outline-none focus-visible:ring-2 focus-visible:ring-green-500/40 disabled:opacity-50"
          >
            Giữ lại
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className="flex h-11 items-center justify-center gap-2 rounded-xl bg-red-600 text-sm font-semibold text-white transition hover:bg-red-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500/40 disabled:opacity-70"
          >
            {loading && <span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" />}
            {loading ? "Đang xóa..." : many ? `Xóa ${list.length} sản phẩm` : "Xóa khỏi giỏ"}
          </button>
        </div>
      </div>
    </div>
  );
}
