import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { Check, RefreshCw, X } from "lucide-react";

import { getOrderDetail } from "../service/orderService";
import CheckoutSteps from "../components/order/CheckoutSteps";
import StatusBadge from "../components/order/StatusBadge";
import Button from "../components/Button";
import { formatCurrency, formatDateTime } from "../utils/format";
import { parseApiError } from "../utils/apiError";
import { formatDate } from "../utils/order";

export default function OrderResultPage() {
  const { orderId } = useParams();
  const { state } = useLocation();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    getOrderDetail(orderId)
      .then((data) => !cancelled && setOrder(data))
      .catch((err) => !cancelled && setError(parseApiError(err).message))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [orderId]);

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center gap-3 text-gray-500">
        <RefreshCw className="animate-spin" size={22} />
        <span>Đang tải kết quả đặt hàng...</span>
      </div>
    );
  }

  // Thất bại khi: trang Checkout báo lỗi, không tải được đơn, hoặc đơn thiếu thanh toán/giao hàng
  const failed = !order || Boolean(state?.failed);
  const incomplete = Boolean(order) && (!order.paymentId || !order.shippingId);
  const paid = order?.paymentStatus === "PAYMENT_SUCCESS";

  return (
    <div className="mx-auto max-w-container px-4 pb-16 pt-8 sm:px-6">
      <CheckoutSteps current={3} />

      <div className="mx-auto max-w-2xl text-center">
        <span
          className={`mx-auto flex size-20 items-center justify-center rounded-full ${
            failed ? "bg-red-50 text-red-600" : "bg-green-100 text-green-700"
          }`}
        >
          {failed ? <X size={40} /> : <Check size={40} />}
        </span>

        <h1 className="mt-5 text-3xl font-bold text-gray-900 sm:text-4xl">
          {failed ? "Đơn hàng cần được kiểm tra" : incomplete ? "Đơn hàng đã được tạo" : "Đặt hàng thành công!"}
        </h1>
        <p className="mt-3 text-gray-600">
          {failed
            ? state?.message || error || "Đơn hàng có thể đã được tạo. Hãy xem chi tiết đơn trước khi đặt lại để tránh trùng đơn."
            : incomplete ? "Đơn hàng đã được ghi nhận, nhưng thông tin thanh toán hoặc giao hàng chưa đầy đủ. Hãy kiểm tra chi tiết đơn." : order?.paymentMethod === "CASH" && !paid ? "Đặt hàng COD thành công. Thanh toán sẽ được xác nhận khi cửa hàng thu tiền; hóa đơn chỉ có sau đó." : "Đặt hàng thành công. Bạn có thể theo dõi đơn trong mục Đơn hàng của tôi."}
        </p>
      </div>

      {order && (
        <div className="mx-auto mt-8 max-w-2xl space-y-4">
          <div className="grid grid-cols-2 gap-4 rounded-xl border border-gray-200 bg-white p-5 shadow-card sm:grid-cols-[1.5fr_1fr_1fr_1fr]">
            <div>
              <p className="text-xs text-gray-500">Mã đơn hàng</p>
              <p className="mt-1 whitespace-nowrap text-sm font-semibold text-gray-900">{order.orderId}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500">Tổng thanh toán</p>
              <p className="mt-1 text-sm font-semibold text-green-700">{formatCurrency(order.totalAmount ?? 0)}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500">Dự kiến giao</p>
              <p className="mt-1 text-sm font-semibold text-gray-900">
                {formatDate(order.estimatedDeliveryDate) || "—"}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-500">Thanh toán</p>
              <div className="mt-1">
                {order.paymentStatus ? (
                  <StatusBadge kind="payment" status={order.paymentStatus} />
                ) : (
                  <span className="text-sm text-gray-500">—</span>
                )}
              </div>
            </div>
          </div>

          {!failed && (
            <ol className="grid grid-cols-3 rounded-xl border border-gray-200 bg-white p-5 text-center shadow-card">
              <li>
                <span className="mx-auto flex size-7 items-center justify-center rounded-full bg-green-600 text-white">
                  <Check size={16} />
                </span>
                <p className="mt-2 text-sm font-medium text-gray-900">Đã đặt hàng</p>
                <p className="text-xs text-gray-500">{formatDateTime(order.orderDate)}</p>
              </li>
              <li>
                <span className="mx-auto flex size-7 items-center justify-center rounded-full border-2 border-green-600">
                  <span className="size-2.5 rounded-full bg-green-600" />
                </span>
                <p className="mt-2 text-sm font-medium text-gray-900">Xác nhận và đóng gói</p>
                <p className="text-xs text-gray-500">Đang xử lý</p>
              </li>
              <li>
                <span className="mx-auto block size-7 rounded-full border-2 border-gray-300" />
                <p className="mt-2 text-sm text-gray-500">Giao hàng dự kiến</p>
                <p className="text-xs text-gray-500">{formatDate(order.estimatedDeliveryDate)}</p>
              </li>
            </ol>
          )}
        </div>
      )}

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        {order && (
          <Button as={Link} to={`/orders/${order.orderId}`} size="l">
            Xem đơn hàng
          </Button>
        )}
        {order && !paid && order.status !== "CANCELLED" && (
          <Button as={Link} to={`/payment/${order.orderId}`} size="l" variant={failed ? "primary" : "secondary"}>
            {failed ? "Thử thanh toán lại" : "Thanh toán"}
          </Button>
        )}
        {order && paid && (
          <Button as={Link} to={`/orders/${order.orderId}/receipt`} size="l" variant="secondary">
            Xem hóa đơn
          </Button>
        )}
        {failed && (
          <Button as={Link} to="/cart" size="l" variant={order ? "secondary" : "primary"}>
            Quay lại giỏ hàng
          </Button>
        )}
        <Button as={Link} to="/" size="l" variant="ghost">
          Tiếp tục mua sắm
        </Button>
      </div>
    </div>
  );
}
