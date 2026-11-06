// Nhãn + màu cho ShippingStatus của BE
export const SHIPPING_STATUS = {
  PENDING: { label: "Chờ lấy hàng", badge: "bg-amber-50 text-amber-700", dot: "bg-amber-500" },
  SHIPPING: { label: "Đang giao", badge: "bg-violet-50 text-violet-700", dot: "bg-violet-500" },
  DELIVERED: { label: "Đã giao", badge: "bg-green-50 text-green-700", dot: "bg-green-600" },
  CANCELLED: { label: "Đã hủy", badge: "bg-red-50 text-red-700", dot: "bg-red-500" },
};

// Luồng hợp lệ: PENDING -> SHIPPING -> DELIVERED / CANCELLED
export const SHIPPING_TRANSITIONS = {
  PENDING: ["PENDING", "SHIPPING", "CANCELLED"],
  SHIPPING: ["SHIPPING", "DELIVERED", "CANCELLED"],
  DELIVERED: ["DELIVERED"],
  CANCELLED: ["CANCELLED"],
};

export const isFinalShipping = (status) => status === "DELIVERED" || status === "CANCELLED";

// Bảng phí khớp Shipping.calculateShippingFee() ở BE
export const FEE = { BASE: 15000, EXPRESS: 20000, FAR: 10000 };
const MAJOR_CITIES = ["hà nội", "ha noi", "hồ chí minh", "ho chi minh", "hcm", "đà nẵng", "da nang"];

export const isMajorCity = (address = "") => {
  const lower = address.toLowerCase();
  return MAJOR_CITIES.some((c) => lower.includes(c));
};

// Tách phí ship ra từng khoản để hiển thị
export function feeBreakdown(shipping) {
  const express = String(shipping?.shippingMethod ?? "").toUpperCase() === "EXPRESS";
  const far = !isMajorCity(shipping?.shippingAddress ?? "");
  return {
    region: far ? "Tỉnh/thành khác" : "Thành phố lớn (HN, HCM, ĐN)",
    base: FEE.BASE,
    express: express ? FEE.EXPRESS : 0,
    far: far ? FEE.FAR : 0,
    total: Number(shipping?.shippingFee ?? FEE.BASE + (express ? FEE.EXPRESS : 0) + (far ? FEE.FAR : 0)),
  };
}

// Hành trình vận đơn suy ra từ trạng thái + các mốc thời gian BE trả về
export function buildJourney(shipping) {
  if (!shipping) return [];
  const { status, estimatedDeliveryDate, actualDeliveryDate } = shipping;
  const order = ["PENDING", "SHIPPING", "DELIVERED"];
  const idx = order.indexOf(status);
  const steps = [
    { key: "PENDING", title: "Đã tạo vận đơn", note: "NOVATECH đang chuẩn bị hàng" },
    { key: "SHIPPING", title: "Đang giao đến bạn", note: "Đơn vị vận chuyển đang giao hàng" },
    {
      key: "DELIVERED",
      title: "Giao hàng thành công",
      note: actualDeliveryDate ? "Khách đã nhận hàng" : "Dự kiến giao",
      date: actualDeliveryDate || estimatedDeliveryDate,
    },
  ];
  if (status === "CANCELLED") {
    return [
      { ...steps[0], state: "done" },
      { key: "CANCELLED", title: "Đã hủy vận đơn", note: "Vận đơn đã bị hủy", state: "cancelled" },
    ];
  }
  return steps.map((s, i) => ({
    ...s,
    state: i < idx || status === "DELIVERED" ? "done" : i === idx ? "current" : "todo",
  }));
}

// Date -> "yyyy-MM-ddTHH:mm:ss" (LocalDateTime của BE, giờ địa phương)
export function toLocalDateTime(date) {
  const p = (x) => String(x).padStart(2, "0");
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}T${p(date.getHours())}:${p(date.getMinutes())}:${p(date.getSeconds())}`;
}
