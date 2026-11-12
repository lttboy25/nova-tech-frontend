import { PAYMENT_STATUS_UI } from "../../utils/payment";
import { SHIPPING_STATUS } from "../../utils/shipping";

// <PaymentBadge status="UNPAID" />  /  <PaymentBadge kind="shipping" status="SHIPPING" />
export default function PaymentBadge({ status, kind = "payment", suffix = false, className = "" }) {
  const info = (kind === "shipping" ? SHIPPING_STATUS : PAYMENT_STATUS_UI)[status];
  if (!info) return <span className="text-sm text-gray-400">—</span>;
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${info.badge} ${className}`}
    >
      <span className={`size-1.5 rounded-full ${info.dot}`} />
      {info.label}
      {suffix && ` (${status})`}
    </span>
  );
}
