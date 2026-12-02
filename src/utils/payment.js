import { Banknote, CreditCard } from "lucide-react";

// Nhãn + màu cho PaymentStatus / PaymentMethod của BE
export const PAYMENT_STATUS_UI = {
  UNPAID: { label: "Chờ xử lý", badge: "bg-amber-50 text-amber-700", dot: "bg-amber-500" },
  PAYMENT_SUCCESS: { label: "Thành công", badge: "bg-green-50 text-green-700", dot: "bg-green-600" },
  REFUNDED: { label: "Đã hoàn tiền", badge: "bg-sky-50 text-sky-700", dot: "bg-sky-500" },
};

export const PAYMENT_METHOD_UI = {
  CASH: { label: "COD", full: "Thanh toán khi nhận hàng (COD)", icon: Banknote },
  CREDIT_CARD: { label: "Thẻ", full: "Thẻ tín dụng", icon: CreditCard },
};

// Mã giao dịch hiển thị: TXN-<8 ký tự đầu của paymentId>
export const txnCode = (paymentId = "") => `TXN-${String(paymentId).slice(0, 8).toUpperCase()}`;

// ===== Kiểm tra thẻ (giả lập, chỉ validate định dạng phía FE) =====
export const onlyDigits = (s = "") => s.replace(/\D/g, "");

// 4242424242424242 -> "4242 4242 4242 4242"
export const formatCardNumber = (s) => onlyDigits(s).slice(0, 19).replace(/(\d{4})(?=\d)/g, "$1 ");

// "1228" -> "12/28"
export const formatExpiry = (s) => {
  const d = onlyDigits(s).slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
};

// Thuật toán Luhn
export function luhnValid(num) {
  const digits = onlyDigits(num);
  if (digits.length < 13) return false;
  let sum = 0;
  let double = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let n = Number(digits[i]);
    if (double) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    double = !double;
  }
  return sum % 10 === 0;
}

export function expiryValid(mmYY) {
  const [mm, yy] = mmYY.split("/").map(Number);
  if (!mm || mm > 12 || yy == null || Number.isNaN(yy)) return false;
  const now = new Date();
  const end = new Date(2000 + yy, mm, 1); // ngày đầu tháng sau tháng hết hạn
  return end > now;
}
