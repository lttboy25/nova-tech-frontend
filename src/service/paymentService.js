import api from "../service/api";
import { cleanParams, toPage, unwrap } from "../utils/apiResponse";

// ===== Payment (module của Thiệu) =====

// 1. POST /payments  { orderId, paymentMethod: CASH | CREDIT_CARD }
export const createPayment = async (orderId, paymentMethod) =>
  unwrap(await api.post("/payments", { orderId, paymentMethod }));

// 2. POST /payments/{paymentId}/process  (giả lập cổng thanh toán)
export const processPayment = async (paymentId) =>
  unwrap(await api.post(`/payments/${paymentId}/process`));

// 3. POST /payments/{paymentId}/confirm  (MANAGER xác nhận đã thu tiền)
export const confirmPayment = async (paymentId) =>
  unwrap(await api.post(`/payments/${paymentId}/confirm`));

// 4. GET /payments/order/{orderId}
export const getPaymentByOrder = async (orderId) =>
  unwrap(await api.get(`/payments/order/${orderId}`));

// GET /payments/{paymentId}/receipt
export const getPaymentReceipt = async (paymentId) =>
  unwrap(await api.get(`/payments/${paymentId}/receipt`));

// 5. GET /payments?method=&status=&page=&size=  (MANAGER)
export const getPayments = async ({ method, status, page = 0, size = 10 } = {}) =>
  toPage(unwrap(await api.get("/payments", { params: cleanParams({ method, status, page, size }) })));
