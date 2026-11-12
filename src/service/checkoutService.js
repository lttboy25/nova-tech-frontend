import api from "./api";

// Các API giao hàng / thanh toán bọc kết quả trong { code, message, result }

// POST /shippings/fee  { shippingAddress, shippingMethod } -> số tiền
export const previewShippingFee = async (shippingAddress, shippingMethod) => {
  const response = await api.post("/shippings/fee", {
    shippingAddress,
    shippingMethod,
  });
  return Number(response.data.result ?? 0);
};

// POST /shippings  { orderId, recipientName, recipientPhone, shippingAddress, shippingMethod }
export const createShipping = async (payload) => {
  const response = await api.post("/shippings", payload);
  return response.data.result;
};

// POST /payments  { orderId, paymentMethod: CASH | CREDIT_CARD }
export const createPayment = async (orderId, paymentMethod) => {
  const response = await api.post("/payments", { orderId, paymentMethod });
  return response.data.result;
};

// POST /payments/{paymentId}/process
export const processPayment = async (paymentId) => {
  const response = await api.post(`/payments/${paymentId}/process`);
  return response.data.result;
};

// POST /payments/{paymentId}/confirm (MANAGER: xác nhận đã thu tiền COD)
export const confirmPayment = async (paymentId) => {
  const response = await api.post(`/payments/${paymentId}/confirm`);
  return response.data.result;
};
