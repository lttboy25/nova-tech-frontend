import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { CreditCard, FileText, RefreshCw } from "lucide-react";

import { cancelOrder, getOrderDetail } from "../service/orderService";
import { useToast } from "../context/ToastContext";
import OrderDetailView from "../components/order/OrderDetailView";
import ConfirmModal from "../components/order/ConfirmModal";
import Button from "../components/Button";
import { parseApiError } from "../utils/apiError";
import { canCancel } from "../utils/order";
import { formatCurrency } from "../utils/format";

export default function OrderDetailPage() {
  const { id } = useParams();
  const toast = useToast();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getOrderDetail(id);
      // API trả rỗng (data = null) -> báo không tìm thấy thay vì để trang lỗi JS / trắng trang
      if (!data) {
        setOrder(null);
        setError("Không tìm thấy đơn hàng hoặc đơn không còn dữ liệu.");
      } else {
        setOrder(data);
      }
    } catch (err) {
      setError(parseApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCancel = async () => {
    setBusy(true);
    try {
      await cancelOrder(id);
      toast.success("Đã hủy đơn hàng");
      setConfirming(false);
      load();
    } catch (err) {
      toast.error("Không thể hủy đơn", parseApiError(err).message);
    } finally {
      setBusy(false);
    }
  };

  if (loading && !order) {
    return (
      <div className="flex items-center justify-center gap-3 py-16 text-gray-500">
        <RefreshCw className="animate-spin" size={20} /> Đang tải đơn hàng...
      </div>
    );
  }

  if (error) {
    return (
      <div className="h-fit rounded-xl border border-red-200 bg-red-50 p-6 text-center">
        <p className="text-red-700">{error}</p>
        <Button as={Link} to="/orders" variant="secondary" className="mt-4">
          Về danh sách đơn
        </Button>
      </div>
    );
  }

  const paid = order.paymentStatus === "PAYMENT_SUCCESS";
  const refunded = order.paymentStatus === "REFUNDED";
  // Chờ xử lý / Đã xác nhận: được hủy; đơn đã thanh toán sẽ được hoàn tiền tự động khi hủy
  const cancellable = canCancel(order.status);

  return (
    <>
      <OrderDetailView
        order={order}
        notice={
          refunded
            ? "Đơn hàng đã được hủy và hoàn tiền."
            : !cancellable && order.status !== "CANCELLED" && order.status !== "DELIVERED"
              ? "Đơn đang được giao nên không thể hủy."
              : null
        }
        actions={
          <>
            <Button variant="secondary" disabled={!cancellable} onClick={() => setConfirming(true)}>
              Hủy đơn hàng
            </Button>
            {!paid && order.status !== "CANCELLED" && (
              <Button as={Link} to={`/payment/${order.orderId}`} icon={CreditCard}>
                Thanh toán
              </Button>
            )}
            {(paid || refunded) && (
              <Button as={Link} to={`/orders/${order.orderId}/receipt`} variant="secondary" icon={FileText}>
                Xem hóa đơn
              </Button>
            )}
          </>
        }
      />

      <ConfirmModal
        open={confirming}
        danger
        title="Hủy đơn hàng?"
        confirmLabel="Hủy đơn"
        loading={busy}
        onConfirm={handleCancel}
        onClose={() => setConfirming(false)}
      >
        Bạn có chắc muốn hủy đơn <b>{order.orderId}</b>? Sản phẩm sẽ được trả lại kho.
        {paid && (
          <span className="mt-2 block font-medium text-gray-900">
            Đơn đã thanh toán: số tiền {formatCurrency(order.totalAmount ?? 0)} sẽ được hoàn về thẻ của bạn.
          </span>
        )}
      </ConfirmModal>
    </>
  );
}
