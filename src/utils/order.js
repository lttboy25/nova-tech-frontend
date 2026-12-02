// Nhãn tiếng Việt + màu cho các enum của BE (OrderStatus, PaymentStatus, PaymentMethod...)

export const ORDER_STATUS = {
  PENDING: { label: "Chờ xử lý", badge: "bg-amber-50 text-amber-700", dot: "bg-amber-500" },
  CONFIRMED: { label: "Đã xác nhận", badge: "bg-sky-50 text-sky-700", dot: "bg-sky-500" },
  SHIPPING: { label: "Đang giao", badge: "bg-violet-50 text-violet-700", dot: "bg-violet-500" },
  DELIVERED: { label: "Đã giao", badge: "bg-green-50 text-green-700", dot: "bg-green-600" },
  CANCELLED: { label: "Đã hủy", badge: "bg-red-50 text-red-700", dot: "bg-red-500" },
};

// Thứ tự các bước để vẽ thanh tiến trình đơn hàng
export const ORDER_STEPS = ["PENDING", "CONFIRMED", "SHIPPING", "DELIVERED"];

// Trạng thái kế tiếp mà quản lý được phép chuyển (khớp isValidTransition ở BE)
export const NEXT_STATUS = {
  PENDING: "CONFIRMED",
  CONFIRMED: "SHIPPING",
  SHIPPING: "DELIVERED",
};

export const NEXT_ACTION_LABEL = {
  PENDING: "Xác nhận",
  CONFIRMED: "Giao hàng",
  SHIPPING: "Đã giao",
};

// Khách chỉ hủy được khi đơn chưa giao (Order.cancel() ở BE)
export const canCancel = (status) => status === "PENDING" || status === "CONFIRMED";

export const PAYMENT_STATUS = {
  UNPAID: { label: "Chưa thanh toán", badge: "bg-amber-50 text-amber-700", dot: "bg-amber-500" },
  PAYMENT_SUCCESS: { label: "Đã thanh toán", badge: "bg-green-50 text-green-700", dot: "bg-green-600" },
  REFUNDED: { label: "Đã hoàn tiền", badge: "bg-sky-50 text-sky-700", dot: "bg-sky-500" },
};

export const PAYMENT_METHOD = {
  CASH: "Thanh toán khi nhận hàng (COD)",
  CREDIT_CARD: "Thẻ tín dụng",
};

export const SHIPPING_METHOD = {
  STANDARD: { label: "Giao tiêu chuẩn", note: "Nhận hàng sau 3–5 ngày" },
  EXPRESS: { label: "Giao nhanh", note: "Nhận hàng sau 1–2 ngày" },
};

// "2026-10-24T09:12:00" -> "24/10/2026"
export function formatDate(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const p = (x) => String(x).padStart(2, "0");
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()}`;
}

// Tiền hàng = tổng thành tiền các dòng sản phẩm
export const sumSubtotal = (details = []) =>
  details.reduce((total, d) => total + Number(d.subtotal ?? 0), 0);

// Tổng số lượng sản phẩm của đơn
export const countQuantity = (details = []) =>
  details.reduce((total, d) => total + Number(d.quantity ?? 0), 0);
