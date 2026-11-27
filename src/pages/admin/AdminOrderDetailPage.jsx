import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Banknote, RefreshCw } from "lucide-react";

import { getAdminOrderDetail, updateOrderStatus } from "../../service/orderService";
import { confirmPayment } from "../../service/checkoutService";
import { useToast } from "../../context/ToastContext";
import OrderDetailView from "../../components/order/OrderDetailView";
import ConfirmModal from "../../components/order/ConfirmModal";
import Button from "../../components/Button";
import { parseApiError } from "../../utils/apiError";
import { NEXT_STATUS, ORDER_STATUS } from "../../utils/order";

export default function AdminOrderDetailPage() {
  const { id } = useParams();
  const toast = useToast();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [action, setAction] = useState(null); // "status" | "payment"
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
  // Đơn COD chưa thu tiền: quản lý xác nhận đã thu để sinh hóa đơn
  const canConfirmPayment = order?.paymentId && order.paymentStatus === "UNPAID" && order.status !== "CANCELLED";

  const runAction = async () => {
    setBusy(true);
    try {
      if (action === "status") {
        await updateOrderStatus(order.orderId, next);
        toast.success("Đã cập nhật trạng thái", `Đơn chuyển sang ${ORDER_STATUS[next].label}.`);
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
        title={action === "payment" ? "Xác nhận đã thu tiền?" : "Cập nhật trạng thái đơn?"}
        confirmLabel="Xác nhận"
        loading={busy}
        onConfirm={runAction}
        onClose={() => setAction(null)}
      >
        {action === "payment" ? (
          <>Đánh dấu đơn <b>{order?.orderId}</b> đã thanh toán và tạo hóa đơn.</>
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
