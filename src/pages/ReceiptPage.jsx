import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Download, FileX, Printer, RefreshCw } from "lucide-react";

import { getOrderDetail } from "../service/orderService";
import { getReceiptByOrder, openReceiptPdf } from "../service/receiptService";
import { useToast } from "../context/ToastContext";
import ReceiptDocument from "../components/order/ReceiptDocument";
import Button from "../components/Button";
import { parseApiError } from "../utils/apiError";

export default function ReceiptPage() {
  const { id } = useParams();
  const toast = useToast();
  const [order, setOrder] = useState(null);
  const [receipt, setReceipt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const orderData = await getOrderDetail(id);
        if (cancelled) return;
        setOrder(orderData);
        // Hóa đơn chỉ sinh ra sau khi thanh toán thành công
        if (orderData.paymentStatus === "PAYMENT_SUCCESS") {
          const receiptData = await getReceiptByOrder(id);
          if (!cancelled) setReceipt(receiptData);
        }
      } catch (err) {
        if (!cancelled) setError(parseApiError(err).message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const downloadPdf = async () => {
    setDownloading(true);
    try {
      await openReceiptPdf(receipt.receiptId);
    } catch (err) {
      toast.error("Không tải được PDF", parseApiError(err).message);
    } finally {
      setDownloading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center gap-3 text-gray-500">
        <RefreshCw className="animate-spin" size={22} /> Đang tải hóa đơn...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 pb-16 pt-8 sm:px-6">
      <div className="no-print mb-5 flex flex-wrap items-center justify-between gap-3">
        <Link
          to={`/orders/${id}`}
          className="inline-flex items-center gap-2 text-sm font-medium text-green-700 hover:text-green-800"
        >
          <ArrowLeft size={16} /> Về chi tiết đơn hàng
        </Link>
        {receipt && (
          <div className="flex gap-2">
            <Button variant="secondary" icon={Printer} onClick={() => window.print()}>
              In
            </Button>
            <Button icon={Download} loading={downloading} onClick={downloadPdf}>
              Tải PDF
            </Button>
          </div>
        )}
      </div>

      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center text-red-700">{error}</div>
      ) : receipt ? (
        <ReceiptDocument receipt={receipt} order={order} />
      ) : (
        <div className="rounded-xl border border-gray-200 bg-white px-6 py-14 text-center shadow-card">
          <FileX className="mx-auto text-gray-300" size={48} strokeWidth={1.25} />
          <p className="mt-3 font-medium text-gray-900">Đơn hàng chưa có hóa đơn</p>
          <p className="mt-1 text-sm text-gray-500">
            {order?.paymentMethod === "CASH"
              ? "Đơn thanh toán khi nhận hàng sẽ có hóa đơn sau khi cửa hàng xác nhận đã thu tiền."
              : "Hóa đơn được tạo sau khi thanh toán thành công."}
          </p>
        </div>
      )}
    </div>
  );
}
