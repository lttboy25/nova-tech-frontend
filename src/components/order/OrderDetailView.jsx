import { Check, Copy, Truck, X } from "lucide-react";

import StatusBadge from "./StatusBadge";
import { useToast } from "../../context/ToastContext";
import { formatCurrency, formatDateTime } from "../../utils/format";
import {
  ORDER_STATUS,
  ORDER_STEPS,
  PAYMENT_METHOD,
  SHIPPING_METHOD,
  formatDate,
  sumSubtotal,
} from "../../utils/order";
import ProductImage from "../product/ProductImage";

const card = "rounded-xl border border-gray-200 bg-white shadow-card";

// Thanh tiến trình: Chờ xử lý -> Đã xác nhận -> Đang giao -> Đã giao
function OrderProgress({ order }) {
  if (order.status === "CANCELLED") {
    return (
      <div className={`${card} flex items-center gap-3 p-5 text-sm text-red-700`}>
        <span className="flex size-9 items-center justify-center rounded-full bg-red-50">
          <X size={18} />
        </span>
        Đơn hàng đã bị hủy.
      </div>
    );
  }

  const current = ORDER_STEPS.indexOf(order.status);
  return (
    <ol className={`${card} grid grid-cols-4 p-5`}>
      {ORDER_STEPS.map((step, i) => {
        const done = i < current || order.status === "DELIVERED";
        const active = i === current && order.status !== "DELIVERED";
        let sub = "";
        if (i === 0) sub = formatDateTime(order.orderDate);
        if (step === "DELIVERED") {
          sub = order.actualDeliveryDate
            ? formatDate(order.actualDeliveryDate)
            : order.estimatedDeliveryDate
              ? `Dự kiến ${formatDate(order.estimatedDeliveryDate)}`
              : "";
        }
        return (
          <li key={step} className="relative text-center">
            {i > 0 && (
              <span
                className={`absolute right-1/2 top-4 h-0.5 w-full -translate-y-1/2 ${
                  i <= current || order.status === "DELIVERED" ? "bg-green-600" : "bg-gray-200"
                }`}
              />
            )}
            <span
              className={`relative mx-auto flex size-8 items-center justify-center rounded-full text-sm ${
                done
                  ? "bg-green-600 text-white"
                  : active
                    ? "border-2 border-green-600 bg-white text-green-700"
                    : "border-2 border-gray-200 bg-white text-gray-400"
              }`}
            >
              {done ? <Check size={16} /> : active && step === "SHIPPING" ? <Truck size={15} /> : i + 1}
            </span>
            <p className={`mt-2 text-xs font-medium sm:text-sm ${done || active ? "text-gray-900" : "text-gray-400"}`}>
              {ORDER_STATUS[step].label}
            </p>
            {sub && <p className="text-[11px] text-gray-500 sm:text-xs">{sub}</p>}
          </li>
        );
      })}
    </ol>
  );
}

// Phần thân trang chi tiết đơn, dùng chung cho khách và quản lý
export default function OrderDetailView({ order, title, actions, notice, showCustomer = false }) {
  const toast = useToast();
  const details = order.orderDetails ?? [];
  const subtotal = sumSubtotal(details);
  const shippingFee = Number(order.shippingFee ?? 0);

  const copyTracking = async () => {
    try {
      await navigator.clipboard.writeText(order.trackingNumber);
      toast.success("Đã sao chép mã vận đơn");
    } catch {
      /* trình duyệt chặn clipboard: bỏ qua */
    }
  };

  return (
    <div className="min-w-0 space-y-5">
      <div className={`${card} flex flex-wrap items-start justify-between gap-4 p-5`}>
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-xl font-bold text-gray-900 sm:text-2xl">{title ?? `Đơn hàng ${order.orderId}`}</h1>
            <StatusBadge status={order.status} />
          </div>
          <p className="mt-1 text-sm text-gray-500">Đặt lúc {formatDateTime(order.orderDate)}</p>
          {notice && <p className="mt-1 text-xs text-gray-500">{notice}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>

      <OrderProgress order={order} />

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 space-y-5">
          <section className={`${card} overflow-hidden`}>
            <h2 className="px-5 pb-3 pt-5 text-lg font-semibold text-gray-900">Sản phẩm</h2>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-sm">
                <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                  <tr>
                    <th className="px-5 py-2.5 text-left font-medium">Sản phẩm</th>
                    <th className="px-3 py-2.5 text-right font-medium">Đơn giá</th>
                    <th className="px-3 py-2.5 text-center font-medium">SL</th>
                    <th className="px-5 py-2.5 text-right font-medium">Thành tiền</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {details.map((d) => (
                    <tr key={d.orderDetailId}>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <ProductImage className="size-11 shrink-0" />
                          <span className="font-medium text-gray-900">
                            {d.name}
                            {d.variantName && <span className="block text-xs font-normal text-gray-500">Phân loại: {d.variantName}</span>}
                          </span>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-right text-gray-600">{formatCurrency(d.unitPrice ?? 0)}</td>
                      <td className="px-3 py-3 text-center text-gray-600">{d.quantity}</td>
                      <td className="px-5 py-3 text-right font-semibold text-gray-900">{formatCurrency(d.subtotal ?? 0)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {order.shippingId && (
            <section className={`${card} p-5`}>
              <h2 className="mb-4 text-lg font-semibold text-gray-900">Theo dõi vận chuyển</h2>
              <dl className="grid gap-4 text-sm sm:grid-cols-3">
                <div>
                  <dt className="text-xs text-gray-500">Hình thức</dt>
                  <dd className="mt-0.5 font-medium text-gray-900">
                    {SHIPPING_METHOD[order.shippingMethod]?.label || order.shippingMethod || "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-gray-500">Mã vận đơn</dt>
                  <dd className="mt-0.5 flex items-center gap-2 font-semibold text-gray-900">
                    {order.trackingNumber || "—"}
                    {order.trackingNumber && (
                      <button
                        type="button"
                        onClick={copyTracking}
                        aria-label="Sao chép mã vận đơn"
                        className="rounded-md border border-gray-200 p-1 text-gray-500 hover:bg-gray-50"
                      >
                        <Copy size={13} />
                      </button>
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-gray-500">
                    {order.actualDeliveryDate ? "Đã giao ngày" : "Dự kiến giao"}
                  </dt>
                  <dd className="mt-0.5 font-medium text-gray-900">
                    {formatDate(order.actualDeliveryDate || order.estimatedDeliveryDate) || "—"}
                  </dd>
                </div>
              </dl>
            </section>
          )}
        </div>

        <div className="space-y-5">
          {showCustomer && (
            <section className={`${card} p-5 text-sm`}>
              <h2 className="mb-3 text-base font-semibold text-gray-900">Khách hàng</h2>
              <p className="font-medium text-gray-900">{order.customerName || "—"}</p>
              <p className="text-gray-600">{order.customerEmail}</p>
              {order.phone && <p className="text-gray-600">{order.phone}</p>}
            </section>
          )}

          <section className={`${card} p-5 text-sm`}>
            <h2 className="mb-3 text-base font-semibold text-gray-900">Thông tin giao hàng</h2>
            {order.shippingId ? (
              <dl className="space-y-3">
                <div>
                  <dt className="text-xs text-gray-500">Người nhận</dt>
                  <dd className="font-medium text-gray-900">{order.recipientName}</dd>
                </div>
                <div>
                  <dt className="text-xs text-gray-500">Số điện thoại</dt>
                  <dd className="font-medium text-gray-900">{order.recipientPhone}</dd>
                </div>
                <div>
                  <dt className="text-xs text-gray-500">Địa chỉ</dt>
                  <dd className="font-medium text-gray-900">{order.shippingAddress}</dd>
                </div>
              </dl>
            ) : (
              <p className="text-gray-500">Đơn chưa có thông tin giao hàng.</p>
            )}
          </section>

          <section className={`${card} p-5 text-sm`}>
            <h2 className="mb-3 text-base font-semibold text-gray-900">Thanh toán</h2>
            {order.paymentId ? (
              <>
                <p className="text-gray-900">{PAYMENT_METHOD[order.paymentMethod] || order.paymentMethod}</p>
                <StatusBadge kind="payment" status={order.paymentStatus} className="mt-2" />
                {order.paymentDate && (
                  <p className="mt-2 text-xs text-gray-500">Đã thanh toán lúc {formatDateTime(order.paymentDate)}</p>
                )}
              </>
            ) : (
              <p className="text-gray-500">Chưa có thông tin thanh toán.</p>
            )}
          </section>

          <section className={`${card} p-5 text-sm`}>
            <h2 className="mb-3 text-base font-semibold text-gray-900">Tổng cộng</h2>
            <dl className="space-y-2 border-b border-gray-200 pb-3">
              <div className="flex justify-between">
                <dt className="text-gray-600">Tạm tính</dt>
                <dd className="text-gray-900">{formatCurrency(subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-gray-600">Phí vận chuyển</dt>
                <dd className="text-gray-900">{formatCurrency(shippingFee)}</dd>
              </div>
            </dl>
            <div className="flex items-center justify-between pt-3">
              <span className="font-medium text-gray-900">Tổng cộng</span>
              <span className="text-xl font-bold text-green-700">{formatCurrency(order.totalAmount ?? subtotal + shippingFee)}</span>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
