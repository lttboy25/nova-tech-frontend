import api from "../service/api";
import { cleanParams, toPage, unwrap } from "../utils/apiResponse";

// ===== Shipping (module của Thiệu) =====

// 1. POST /shippings  { orderId, recipientName, recipientPhone, shippingAddress, shippingMethod }
export const createShipping = async (payload) => unwrap(await api.post("/shippings", payload));

// 2. POST /shippings/fee  { shippingAddress, shippingMethod } -> số tiền
export const previewShippingFee = async (shippingAddress, shippingMethod) => {
  const fee = Number(unwrap(await api.post("/shippings/fee", { shippingAddress, shippingMethod })));
  if (!Number.isFinite(fee) || fee < 0) throw new Error("Phí giao hàng không hợp lệ từ máy chủ");
  return fee;
};

// 3. PATCH /shippings/{id}/status  { status }  (MANAGER)
export const updateShippingStatus = async (shippingId, status) =>
  unwrap(await api.patch(`/shippings/${shippingId}/status`, { status }));

// 4. GET /shippings/{id}/track
export const trackShipment = async (shippingId) =>
  unwrap(await api.get(`/shippings/${shippingId}/track`));

// 5. GET /shippings?status=&page=&size=  (MANAGER)
export const getShippings = async ({ status, page = 0, size = 10 } = {}) =>
  toPage(unwrap(await api.get("/shippings", { params: cleanParams({ status, page, size }) })));

// 6. PATCH /shippings/{id}/actual-delivery  { actualDeliveryDate: "yyyy-MM-ddTHH:mm:ss" }
export const updateActualDelivery = async (shippingId, actualDeliveryDate) =>
  unwrap(await api.patch(`/shippings/${shippingId}/actual-delivery`, { actualDeliveryDate }));

// GET /shippings/order/{orderId}
export const getShippingByOrder = async (orderId) =>
  unwrap(await api.get(`/shippings/order/${orderId}`));
