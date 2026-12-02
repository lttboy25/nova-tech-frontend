import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Ban, Banknote, RefreshCw } from "lucide-react";

import { getAdminOrderDetail, updateOrderStatus } from "../../service/orderService";
import { confirmPayment } from "../../service/checkoutService";
import { useToast } from "../../context/ToastContext";
import OrderDetailView from "../../components/order/OrderDetailView";
import ConfirmModal from "../../components/order/ConfirmModal";
import Button from "../../components/Button";
import { parseApiError } from "../../utils/apiError";
import { NEXT_STATUS, ORDER_STATUS, canCancel } from "../../utils/order";
import { formatCurrency } from "../../utils/format";

export default function AdminOrderDetailPage() {
  const { id } = useParams();
  const toast = useToast();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [action, setAction] = useState(null); // "status" | "payment" | "cancel"
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getAdminOrderDetail(id);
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

  const next = order ? NEXT_STATUS[order.status] : null;
  // Xác nhận đã thu tiền: chỉ khi đơn ĐÃ GIAO mà thanh toán vẫn chưa ghi nhận (COD)
  const canConfirmPayment = order?.paymentId && order.paymentStatus === "UNPAID" && order.status === "DELIVERED";
  // Hủy đơn: Chờ xử lý / Đã xác nhận -> được hủy; Đang giao -> nút bị khóa; Đã giao / Đã hủy -> ẩn
  const showCancel = order && (canCancel(order.status) || order.status === "SHIPPING");
  const cancelEnabled = order && canCancel(order.status);
  const paidOnline = order?.paymentStatus === "PAYMENT_SUCCESS";

  const runAction = async () => {
    setBusy(true);
    try {
      if (action === "status") {
        await updateOrderStatus(order.orderId, next);
        toast.success("Đã cập nhật trạng thái", `Đơn chuyển sang ${ORDER_STATUS[next].label}.`);
      } else if (action === "cancel") {
        await updateOrderStatus(order.orderId, "CANCELLED");
        toast.success("Đã hủy đơn hàng", `Đơn ${order.orderId} đã được hủy, tồn kho đã được hoàn lại.`);
      } else {
        await confirmPayment(order.paymentId);
        toast.success("Đã xác nhận thanh toán", "Hóa đơn đã được tạo cho đơn hàng.");
      }
      setAction(null);
      load();
    } catch (err) {
      setAction(null);
      toast.error("Không thể cập nhật", parseApiError(err).message);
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

  return (
    <div className="mx-auto max-w-[1200px]">
      <Link
        to="/admin/orders"
        className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-green-700 hover:text-green-800"
      >
        <ArrowLeft size={16} /> Danh sách đơn hàng
      </Link>

      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center text-red-700">{error}</div>
      ) : (
        <OrderDetailView
          order={order}
          showCustomer
          actions={
            <>
              {showCancel && (
                <span title={cancelEnabled ? undefined : "Đơn đang giao, không thể hủy"}>
                  <Button
                    variant="danger"
                    icon={Ban}
                    disabled={!cancelEnabled}
                    onClick={() => setAction("cancel")}
                  >
                    Hủy đơn hàng
                  </Button>
                </span>
              )}
              {canConfirmPayment && (
                <Button variant="secondary" icon={Banknote} onClick={() => setAction("payment")}>
                  Xác nhận đã thu tiền
                </Button>
              )}
              {next && (
                <Button onClick={() => setAction("status")}>
                  Chuyển sang “{ORDER_STATUS[next].label}”
                </Button>
              )}
            </>
          }
        />
      )}

      <ConfirmModal
        open={Boolean(action)}
        title={action === "payment" ? "Xác nhận đã thu tiền?" : action === "cancel" ? "Hủy đơn hàng?" : "Cập nhật trạng thái đơn?"}
        confirmLabel={action === "cancel" ? "Hủy đơn" : "Xác nhận"}
        danger={action === "cancel"}
        loading={busy}
        onConfirm={runAction}
        onClose={() => setAction(null)}
      >
        {action === "payment" ? (
          <>Đánh dấu đơn <b>{order?.orderId}</b> đã thanh toán và tạo hóa đơn.</>
        ) : action === "cancel" ? (
          <>
            Đơn <b>{order?.orderId}</b> sẽ chuyển sang <b>Đã hủy</b> và số lượng sản phẩm được hoàn lại vào kho.
            Thao tác này không thể hoàn tác.
            {paidOnline && (
              <span className="mt-2 block font-medium text-red-700">
                Đơn này đã thanh toán thành công. Hệ thống sẽ tự hoàn {formatCurrency(order?.totalAmount ?? 0)} cho khách khi hủy.
              </span>
            )}
          </>
        ) : (
          <>
            Chuyển đơn <b>{order?.orderId}</b> từ {ORDER_STATUS[order?.status]?.label} sang{" "}
            <b>{next && ORDER_STATUS[next].label}</b>.
          </>
        )}
      </ConfirmModal>
    </div>
  );
}
