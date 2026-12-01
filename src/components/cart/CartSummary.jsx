import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { useComingSoon } from "../../context/ComingSoonContext";

const formatCurrency = (value) =>
  Number(value ?? 0).toLocaleString("vi-VN") + "đ";

export default function CartSummary({
  selectedItems,
  selectedTotal,
  loading,
  onCheckout,
}) {
  const comingSoon = useComingSoon();
  const selectedQuantity = selectedItems.reduce(
    (total, item) => total + item.quantity,
    0,
  );

  return (
    <aside className="rounded-xl border border-[#e2e6eb] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] sm:p-6">
      <h2 className="text-lg font-bold text-[#111827]">Tóm tắt đơn hàng</h2>

      <div className="mt-5 space-y-3 text-sm">
        <div className="flex items-start justify-between gap-3">
          <span className="text-[#475569]">
            Tạm tính ({selectedItems.length} sản phẩm đã chọn)
          </span>
          <span className="shrink-0 font-semibold text-[#111827]">
            {formatCurrency(selectedTotal)}
          </span>
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="text-[#475569]">Phí vận chuyển</span>
          <span className="text-right text-[#64748b]">Tính ở bước sau</span>
        </div>
      </div>

      <form
        className="mt-5 flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          comingSoon({
            feature: "Mã giảm giá",
            message: "Chức năng áp dụng mã giảm giá sẽ sớm được cập nhật. Hiện tại bạn vẫn có thể đặt hàng bình thường với giá niêm yết.",
          });
        }}
      >
        <input
          type="text"
          aria-label="Mã giảm giá"
          placeholder="Mã giảm giá"
          disabled='true'
          className="min-w-0 flex-1 rounded-lg border border-[#d5dae2] px-3 py-2.5 text-sm outline-none placeholder:text-[#94a3b8] focus:border-green-600"
        />

        <button
          type="submit"
          className="rounded-lg border border-[#d5dae2] px-3 py-2 text-sm font-medium text-[#111827] hover:bg-gray-50"
        >
          Áp dụng
        </button>
      </form>

      <div className="my-5 border-t border-[#e2e6eb]" />

      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-medium text-[#111827]">Tổng cộng</span>

        <span className="text-xl font-bold text-[#15803d] sm:text-[27px]">
          {formatCurrency(selectedTotal)}
        </span>
      </div>

      <button
        type="button"
        onClick={onCheckout}
        disabled={loading || selectedItems.length === 0}
        className="mt-5 w-full rounded-lg bg-[#16a34a] px-4 py-3 text-sm font-semibold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        Tiến hành thanh toán ({selectedQuantity})
      </button>

      <p className="mt-3 text-xs leading-4 text-[#64748b]">
        Chỉ các sản phẩm đã chọn được tính tiền và chuyển sang đặt hàng.
      </p>

      <Link
        to="/"
        className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-[#15803d] hover:text-green-800"
      >
        <ArrowLeft size={15} />
        Tiếp tục mua sắm
      </Link>

      {loading && (
        <p className="mt-3 text-xs text-gray-400">Đang cập nhật giỏ hàng...</p>
      )}
    </aside>
  );
}
