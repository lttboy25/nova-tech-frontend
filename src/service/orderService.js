import { unwrapResponse } from "./unwrapResponse";
import api from "./axiosClient";

// Bỏ các tham số rỗng để không gửi "?status=" lên BE
const clean = (params) =>
  Object.fromEntries(
    Object.entries(params).filter(
      ([, value]) => value !== undefined && value !== null && value !== "",
    ),
  );

// ===== Khách hàng =====

// POST /order/from-cart  { cartItemIds } -> OrderResponseDTO
export const createOrderFromCart = async (cartItemIds) => {
  const response = await api.post("/order/from-cart", { cartItemIds });
  return unwrapResponse(response);
};

// GET /order?status=&keyword=&page=&size=&sort= -> Page<OrderSummaryResponseDTO>
export const getMyOrders = async ({ status, keyword, page = 0, size = 5 } = {}) => {
  const response = await api.get("/order", {
    params: clean({ status, keyword, page, size, sort: "orderDate,desc" }),
  });
  return unwrapResponse(response);
};

// GET /order/history -> các đơn đã giao (DELIVERED)
export const getOrderHistory = async ({ page = 0, size = 10 } = {}) => {
  const response = await api.get("/order/history", {
    params: { page, size, sort: "orderDate,desc" },
  });
  return unwrapResponse(response);
};

// GET /order/{orderId} -> OrderResponseDTO
export const getOrderDetail = async (orderId) => {
  const response = await api.get(`/order/${orderId}`);
  return unwrapResponse(response);
};

// PATCH /order/{orderId}/cancel -> 204
export const cancelOrder = async (orderId) => {
  await api.patch(`/order/${orderId}/cancel`);
};

// ===== Quản lý (MANAGER) =====

// GET /order/admin?status=&keyword=&fromDate=&toDate=&page=&size=
export const getAdminOrders = async ({
  status,
  keyword,
  userId,
  fromDate,
  toDate,
  page = 0,
  size = 10,
} = {}) => {
  const response = await api.get("/order/admin", {
    params: clean({
      status,
      keyword,
      userId,
      fromDate,
      toDate,
      page,
      size,
      sort: "orderDate,desc",
    }),
  });
  return unwrapResponse(response);
};

// GET /order/admin/{orderId}
export const getAdminOrderDetail = async (orderId) => {
  const response = await api.get(`/order/admin/${orderId}`);
  return unwrapResponse(response);
};

// PATCH /order/admin/{orderId}?status=CONFIRMED
export const updateOrderStatus = async (orderId, status) => {
  const response = await api.patch(`/order/admin/${orderId}`, null, {
    params: { status },
  });
  return unwrapResponse(response);
};

// PATCH /order/admin/status  { orderIds, newStatus }
export const updateOrderStatusBatch = async (orderIds, newStatus) => {
  const response = await api.patch("/order/admin/status", {
    orderIds,
    newStatus,
  });
  return unwrapResponse(response);
};
