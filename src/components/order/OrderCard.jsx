import { Link } from "react-router-dom";
import StatusBadge from "./StatusBadge";
import { formatCurrency, formatDateTime } from "../../utils/format";
import { canCancel } from "../../utils/order";
import ProductImage from "../product/ProductImage";

const MAX_ITEMS = 2;

// Thẻ đơn hàng trong danh sách "Đơn hàng của tôi" / "Lịch sử mua hàng"
export default function OrderCard({ order, onCancel, extraAction }) {
  const details = order.orderDetails ?? [];
  const hidden = details.length - MAX_ITEMS;

  return (
    <article className="rounded-xl border border-gray-200 bg-white shadow-card">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 px-5 py-3">
        <p className="text-sm">
          <span className="font-semibold text-gray-900">{order.orderId}</span>
          <span className="ml-2 text-gray-500">{formatDateTime(order.orderDate)}</span>
        </p>
        <StatusBadge status={order.status} />
      </header>

      <ul className="divide-y divide-gray-100 px-5">
        {details.slice(0, MAX_ITEMS).map((d) => (
          <li key={d.orderDetailId} className="flex items-center gap-3 py-3">
            <ProductImage className="size-12 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-gray-900">{d.name}{d.variantName ? ` · ${d.variantName}` : ''}</p>
              <p className="text-xs text-gray-500">Số lượng: {d.quantity}</p>
            </div>
            <span className="text-sm text-gray-900">{formatCurrency(d.subtotal ?? 0)}</span>
          </li>
        ))}
      </ul>
      {hidden > 0 && <p className="px-5 pb-2 text-xs text-gray-500">và {hidden} sản phẩm khác</p>}

      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-200 px-5 py-3">
        <p className="text-sm text-gray-600">
          Tổng tiền{" "}
          <span className="ml-1 text-lg font-bold text-green-700">{formatCurrency(order.totalAmount ?? 0)}</span>
        </p>
        <div className="flex gap-2">
          <Link
            to={`/orders/${order.orderId}`}
            className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-900 hover:bg-gray-50"
          >
            Xem chi tiết
          </Link>
          {/* Đơn đã thanh toán thì khách không tự hủy (liên hệ cửa hàng) */}
          {onCancel && canCancel(order.status) && order.paymentStatus !== "PAYMENT_SUCCESS" && (
            <button
              type="button"
              onClick={() => onCancel(order)}
              className="rounded-lg border border-red-200 px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-red-50"
            >
              Hủy đơn
            </button>
          )}
          {extraAction}
        </div>
      </footer>
    </article>
  );
}
