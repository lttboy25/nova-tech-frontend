import { useCallback, useEffect, useState } from "react";
import { Download, Eye, Printer, RefreshCw, X } from "lucide-react";

import { getAdminReceipts, openReceiptPdf } from "../../service/receiptService";
import { getAdminOrderDetail } from "../../service/orderService";
import { useToast } from "../../context/ToastContext";
import ReceiptDocument, { receiptNumber } from "../../components/order/ReceiptDocument";
import StatusBadge from "../../components/order/StatusBadge";
import Pagination from "../../components/order/Pagination";
import Button from "../../components/Button";
import { formatCurrency, formatDateTime } from "../../utils/format";
import { parseApiError } from "../../utils/apiError";

const PAGE_SIZE = 10;
const SHORT_METHOD = { CASH: "COD", CREDIT_CARD: "Thẻ tín dụng" };
const input =
  "h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-900 outline-none focus:border-green-600 focus:ring-2 focus:ring-green-500/25";

// Khung trượt bên phải xem trước hóa đơn
function ReceiptPreview({ receipt, onClose }) {
  const toast = useToast();
  const [order, setOrder] = useState(null);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    getAdminOrderDetail(receipt.orderId)
      .then(setOrder)
      .catch((err) => toast.error("Không tải được đơn hàng", parseApiError(err).message));
  }, [receipt.orderId, toast]);

  const download = async () => {
    setDownloading(true);
    try {
      await openReceiptPdf(receipt.receiptId);
    } catch (err) {
      toast.error("Không tải được PDF", parseApiError(err).message);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[80] flex justify-end bg-gray-900/40" onClick={onClose}>
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Xem trước hóa đơn"
        className="flex h-full w-full max-w-2xl flex-col bg-gray-50"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="no-print flex items-center justify-between gap-3 border-b border-gray-200 bg-white px-5 py-4">
          <div>
            <p className="text-lg font-semibold text-gray-900">Xem trước hóa đơn</p>
            <p className="font-mono text-xs text-gray-500">{receiptNumber(receipt)}</p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="secondary" icon={Printer} onClick={() => window.print()} disabled={!order}>
              In
            </Button>
            <Button icon={Download} loading={downloading} onClick={download}>
              Tải PDF
            </Button>
            <button type="button" aria-label="Đóng" onClick={onClose} className="rounded-md p-1.5 text-gray-500 hover:bg-gray-100">
              <X size={20} />
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-5">
          {order ? (
            <ReceiptDocument receipt={receipt} order={order} />
          ) : (
            <div className="flex items-center justify-center gap-3 py-16 text-gray-500">
              <RefreshCw className="animate-spin" size={20} /> Đang tải...
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}

export default function AdminReceiptsPage() {
  const [range, setRange] = useState({ fromDate: "", toDate: "" });
  const [page, setPage] = useState(0);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [preview, setPreview] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setData(await getAdminReceipts({ ...range, page, size: PAGE_SIZE }));
    } catch (err) {
      setError(parseApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, [range, page]);

  useEffect(() => {
    load();
  }, [load]);

  const setDate = (name, value) => {
    setRange((r) => ({ ...r, [name]: value }));
    setPage(0);
  };

  const receipts = data?.content ?? [];
  const pageTotal = receipts.reduce((sum, r) => sum + Number(r.amount ?? 0), 0);

  return (
    <div className="mx-auto max-w-[1200px]">
      <h1 className="text-3xl font-bold text-gray-900">Quản lý hóa đơn</h1>
      <p className="mt-1 text-sm text-gray-500">Tra cứu, in và tải hóa đơn bán hàng.</p>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-card">
          <p className="text-sm text-gray-600">Số hóa đơn {range.fromDate && range.toDate ? "trong khoảng đã chọn" : ""}</p>
          <p className="mt-1 text-2xl font-bold text-gray-900">{data?.totalElements ?? "—"}</p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-card">
          <p className="text-sm text-gray-600">Tổng giá trị trang này</p>
          <p className="mt-1 text-2xl font-bold text-green-700">{formatCurrency(pageTotal)}</p>
        </div>
      </div>

      <section className="mt-5 rounded-xl border border-gray-200 bg-white shadow-card">
        <div className="flex flex-wrap items-center gap-3 p-4">
          <span className="text-sm text-gray-600">Ngày thanh toán</span>
          <input
            type="date"
            aria-label="Từ ngày"
            value={range.fromDate}
            max={range.toDate || undefined}
            onChange={(e) => setDate("fromDate", e.target.value)}
            className={input}
          />
          <span className="text-gray-400">–</span>
          <input
            type="date"
            aria-label="Đến ngày"
            value={range.toDate}
            min={range.fromDate || undefined}
            onChange={(e) => setDate("toDate", e.target.value)}
            className={input}
          />
          {(range.fromDate || range.toDate) && (
            <button
              type="button"
              onClick={() => {
                setRange({ fromDate: "", toDate: "" });
                setPage(0);
              }}
              className="text-sm text-gray-600 hover:text-gray-900"
            >
              Xóa lọc
            </button>
          )}
          {range.fromDate && !range.toDate && (
            <span className="text-xs text-amber-600">Chọn thêm ngày kết thúc để lọc</span>
          )}
        </div>

        {error ? (
          <div className="p-6 text-center">
            <p className="text-red-700">{error}</p>
            <Button className="mt-3" onClick={load}>Thử lại</Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className={`w-full min-w-[820px] text-sm ${loading ? "opacity-60" : ""}`}>
              <thead className="border-y border-gray-200 bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-3 py-3 text-left font-medium">Số hóa đơn</th>
                  <th className="px-2.5 py-3 text-left font-medium">Mã đơn</th>
                  <th className="px-2.5 py-3 text-left font-medium">Khách hàng</th>
                  <th className="px-2.5 py-3 text-left font-medium">Ngày TT</th>
                  <th className="px-2.5 py-3 text-left font-medium">Hình thức</th>
                  <th className="px-2.5 py-3 text-right font-medium">Số tiền</th>
                  <th className="px-2.5 py-3 text-left font-medium">Trạng thái</th>
                  <th className="px-3 py-3 text-right font-medium">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {loading && !data ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-gray-500">
                      <RefreshCw className="mr-2 inline animate-spin" size={18} /> Đang tải...
                    </td>
                  </tr>
                ) : receipts.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-gray-500">Chưa có hóa đơn nào.</td>
                  </tr>
                ) : (
                  receipts.map((r) => (
                    <tr key={r.receiptId} className="hover:bg-gray-50">
                      <td className="whitespace-nowrap px-3 py-3 font-mono text-xs font-semibold text-gray-900">{receiptNumber(r)}</td>
                      <td className="whitespace-nowrap px-2.5 py-3 text-gray-700">{r.orderId}</td>
                      <td className="px-2.5 py-3">
                        <span className="block max-w-[160px] truncate text-gray-900">{r.customerName || "—"}</span>
                        <span className="block max-w-[160px] truncate text-xs text-gray-500">{r.customerEmail}</span>
                      </td>
                      <td className="px-2.5 py-3 text-gray-600">
                        {formatDateTime(r.paymentDate).split(" ")[0]}
                        <span className="block text-xs text-gray-500">{formatDateTime(r.paymentDate).split(" ")[1]}</span>
                      </td>
                      <td className="whitespace-nowrap px-2.5 py-3 text-gray-600">{SHORT_METHOD[r.paymentMethod] || r.paymentMethod}</td>
                      <td className="whitespace-nowrap px-2.5 py-3 text-right font-semibold text-gray-900">
                        {formatCurrency(r.amount ?? 0)}
                      </td>
                      <td className="px-2.5 py-3">
                        <StatusBadge kind="payment" status={r.status} />
                      </td>
                      <td className="px-3 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => setPreview(r)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-900 hover:bg-gray-50"
                        >
                          <Eye size={15} /> Xem
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {data && (
          <div className="px-4 pb-4">
            <Pagination
              page={data.number ?? page}
              size={PAGE_SIZE}
              totalElements={data.totalElements}
              totalPages={data.totalPages}
              onChange={setPage}
              unit="hóa đơn"
            />
          </div>
        )}
      </section>

      {preview && <ReceiptPreview receipt={preview} onClose={() => setPreview(null)} />}
    </div>
  );
}
