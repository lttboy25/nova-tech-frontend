import Logo from "../Logo";
import { formatCurrency, formatDateTime } from "../../utils/format";
import { formatDate, PAYMENT_METHOD, sumSubtotal } from "../../utils/order";
import { numberToVietnameseWords } from "../../utils/numberToWords";

// Số hóa đơn hiển thị: HD-<8 ký tự đầu receiptId>
export const receiptNumber = (receipt) =>
  receipt?.receiptId ? `HD-${String(receipt.receiptId).slice(0, 8).toUpperCase()}` : "";

// Bản hóa đơn bán hàng (dùng cho trang Hóa đơn và khung xem trước của quản lý)
export default function ReceiptDocument({ receipt, order }) {
  const details = order?.orderDetails ?? [];
  const subtotal = sumSubtotal(details);
  const shippingFee = Number(order?.shippingFee ?? 0);
  const total = Number(receipt?.amount ?? order?.totalAmount ?? subtotal + shippingFee);
  const paid = receipt?.status === "PAYMENT_SUCCESS";
  const refunded = receipt?.status === "REFUNDED";

  return (
    <div className="print-area rounded-xl border border-gray-200 bg-white p-6 text-sm text-gray-900 shadow-card sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Logo />
          <p className="mt-3 font-semibold">CÔNG TY TNHH NOVATECH</p>
          <p className="text-gray-600">12 Nguyễn Văn Bảo, P.4, Q. Gò Vấp, TP. Hồ Chí Minh</p>
        </div>
        <div className="text-right">
          <p className="text-lg font-bold">HÓA ĐƠN BÁN HÀNG</p>
          <p className="text-gray-600">
            Số: <span className="font-semibold text-gray-900">{receiptNumber(receipt)}</span>
          </p>
          <p className="text-gray-600">Mã đơn: {receipt?.orderId}</p>
          <p className="text-gray-600">Ngày: {formatDate(receipt?.paymentDate) || "—"}</p>
        </div>
      </div>

      <div className="mt-5 rounded-lg bg-gray-50 px-4 py-3">
        <p className="font-semibold">
          {order?.recipientName || receipt?.customerName}
          {order?.recipientPhone && ` · ${order.recipientPhone}`}
        </p>
        {order?.shippingAddress && <p className="text-gray-600">{order.shippingAddress}</p>}
        <p className="text-gray-600">
          Thanh toán: {PAYMENT_METHOD[receipt?.paymentMethod] || receipt?.paymentMethod}
        </p>
      </div>

      <table className="mt-5 w-full">
        <thead className="border-y-2 border-gray-900 text-xs uppercase">
          <tr>
            <th className="py-2 text-left">STT</th>
            <th className="py-2 text-left">Sản phẩm</th>
            <th className="py-2 text-center">SL</th>
            <th className="py-2 text-right">Đơn giá</th>
            <th className="py-2 text-right">Thành tiền</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200">
          {details.map((d, i) => (
            <tr key={d.orderDetailId}>
              <td className="py-2">{i + 1}</td>
              <td className="py-2">{d.name}{d.variantName ? ` (${d.variantName})` : ''}</td>
              <td className="py-2 text-center">{d.quantity}</td>
              <td className="py-2 text-right">{formatCurrency(d.unitPrice ?? 0)}</td>
              <td className="py-2 text-right">{formatCurrency(d.subtotal ?? 0)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="mt-3 flex flex-wrap items-start justify-between gap-4 border-t border-gray-200 pt-3">
        <span
          className={`-rotate-6 rounded-md border-2 px-3 py-1 text-base font-bold uppercase tracking-wide ${
            paid
              ? "border-green-600 text-green-600"
              : refunded
                ? "border-sky-600 text-sky-600"
                : "border-amber-500 text-amber-600"
          }`}
        >
          {paid ? "Đã thanh toán" : refunded ? "Đã hoàn tiền" : "Chưa thanh toán"}
        </span>
        {refunded && receipt?.refundDate && (
          <p className="w-full text-sky-700">Đơn đã hủy, hoàn tiền lúc {formatDateTime(receipt.refundDate)}.</p>
        )}
        <dl className="w-64 space-y-1">
          <div className="flex justify-between">
            <dt className="text-gray-600">Tạm tính</dt>
            <dd>{formatCurrency(subtotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-gray-600">Phí vận chuyển</dt>
            <dd>{formatCurrency(shippingFee)}</dd>
          </div>
          <div className="flex justify-between border-t-2 border-gray-900 pt-1.5 text-base font-bold">
            <dt>Tổng cộng</dt>
            <dd>{formatCurrency(total)}</dd>
          </div>
        </dl>
      </div>

      <p className="mt-4 italic text-gray-600">Bằng chữ: {numberToVietnameseWords(total)}.</p>

      <div className="mt-8 grid grid-cols-2 text-center">
        <div>
          <p className="font-semibold">Người mua hàng</p>
          <p className="text-xs text-gray-500">(Ký, ghi rõ họ tên)</p>
        </div>
        <div>
          <p className="font-semibold">Người bán hàng</p>
          <p className="text-xs text-gray-500">(Ký, đóng dấu)</p>
        </div>
      </div>

      <p className="mt-16 border-t border-gray-200 pt-3 text-center text-xs text-gray-500">
        Cảm ơn quý khách đã mua sắm tại NOVATECH!
      </p>
    </div>
  );
}
