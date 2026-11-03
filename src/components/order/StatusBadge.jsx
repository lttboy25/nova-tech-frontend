import { ORDER_STATUS, PAYMENT_STATUS } from "../../utils/order";

// <StatusBadge status="PENDING" />            -> nhãn trạng thái đơn
// <StatusBadge status="UNPAID" kind="payment" /> -> nhãn trạng thái thanh toán
export default function StatusBadge({ status, kind = "order", className = "" }) {
  const map = kind === "payment" ? PAYMENT_STATUS : ORDER_STATUS;
  const info = map[status];
  if (!info) return null;

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${info.badge} ${className}`}
    >
      <span className={`size-1.5 rounded-full ${info.dot}`} />
      {info.label}
    </span>
  );
}
