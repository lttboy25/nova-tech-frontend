import { unwrapResponse } from "./unwrapResponse";
import api from "./axiosClient";

// Các API giao hàng / thanh toán bọc kết quả trong { code, message, result }

// POST /shippings/fee  { shippingAddress, shippingMethod } -> số tiền
export const previewShippingFee = async (shippingAddress, shippingMethod) => {
  const response = await api.post("/shippings/fee", {
    shippingAddress,
    shippingMethod,
  });
  const fee = Number(unwrapResponse(response));
  if (!Number.isFinite(fee) || fee < 0) throw new Error("Phí giao hàng không hợp lệ từ máy chủ");
  return fee;
};

// POST /shippings  { orderId, recipientName, recipientPhone, shippingAddress, shippingMethod }
export const createShipping = async (payload) => {
  const response = await api.post("/shippings", payload);
  return unwrapResponse(response);
};

// POST /payments  { orderId, paymentMethod: CASH | CREDIT_CARD }
export const createPayment = async (orderId, paymentMethod) => {
  const response = await api.post("/payments", { orderId, paymentMethod });
  return unwrapResponse(response);
};

// POST /payments/{paymentId}/process
export const processPayment = async (paymentId) => {
  const response = await api.post(`/payments/${paymentId}/process`);
  return unwrapResponse(response);
};

// POST /payments/{paymentId}/confirm (MANAGER: xác nhận đã thu tiền COD)
export const confirmPayment = async (paymentId) => {
  const response = await api.post(`/payments/${paymentId}/confirm`);
  return unwrapResponse(response);
};
