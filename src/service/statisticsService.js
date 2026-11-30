import api from "../service/api";
import { cleanParams, unwrap } from "../utils/apiResponse";

// ===== Thống kê (MANAGER) =====
// from / to kiểu "yyyy-MM-dd" (LocalDate), đều không bắt buộc; to được tính trọn ngày.

// 1. GET /statistics/revenue?period=DAY|MONTH|YEAR&from=&to=  (ISO LocalDateTime)
export const getRevenueStats = async ({ period = "MONTH", from, to } = {}) =>
    unwrap(await api.get("/statistics/revenue", { params: cleanParams({ period, from, to }) })) ?? [];

// 2. GET /statistics/orders?from=&to= -> [{ status, count }]
export const getOrderStatusStats = async ({ from, to } = {}) =>
    unwrap(await api.get("/statistics/orders", { params: cleanParams({ from, to }) })) ?? [];

// 3. GET /statistics/inventory?threshold= -> [{ productId, name, stock, status }]
export const getInventoryStats = async (threshold = 10) =>
    unwrap(await api.get("/statistics/inventory", { params: { threshold } })) ?? [];

// 4. GET /statistics/best-sellers?limit=&from=&to= -> [{ productId, name, totalSold, revenue }]
export const getBestSellers = async ({ limit = 5, from, to } = {}) =>
    unwrap(await api.get("/statistics/best-sellers", { params: cleanParams({ limit, from, to }) })) ?? [];

// 5. GET /statistics/category-revenue | /statistics/brand-revenue?from=&to= -> [{ id, name, revenue, quantitySold }]
export const getCategoryRevenue = async ({ from, to } = {}) =>
    unwrap(await api.get("/statistics/category-revenue", { params: cleanParams({ from, to }) })) ?? [];
export const getBrandRevenue = async ({ from, to } = {}) =>
    unwrap(await api.get("/statistics/brand-revenue", { params: cleanParams({ from, to }) })) ?? [];

// 6. GET /statistics/summary?from=&to= -> KPI + so với kỳ liền trước (cùng độ dài)
// { totalRevenue, totalOrders, averageOrderValue, deliveredOrders, cancelledOrders, allOrders,
//   previousRevenue, previousOrders, revenueGrowthPercent, orderGrowthPercent }
export const getSummary = async ({ from, to } = {}) =>
    unwrap(await api.get("/statistics/summary", { params: cleanParams({ from, to }) }));

// 7. GET /statistics/customer-revenue?from=&to=&page=&size= -> Page<{ userId, fullName, email, totalOrders, totalSpent, lastOrderDate }>
export const getCustomerRevenue = async ({ from, to, page = 0, size = 10 } = {}) =>
    unwrap(await api.get("/statistics/customer-revenue", { params: cleanParams({ from, to, page, size }) }));