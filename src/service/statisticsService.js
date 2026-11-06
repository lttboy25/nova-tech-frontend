import api from "../service/api";
import { cleanParams, unwrap } from "../utils/apiResponse";

// ===== Thống kê (MANAGER) =====

// 1. GET /statistics/revenue?period=DAY|MONTH|YEAR&from=&to=  (ISO LocalDateTime)
export const getRevenueStats = async ({ period = "MONTH", from, to } = {}) =>
  unwrap(await api.get("/statistics/revenue", { params: cleanParams({ period, from, to }) })) ?? [];

// 2. GET /statistics/orders -> [{ status, count }]
export const getOrderStatusStats = async () => unwrap(await api.get("/statistics/orders")) ?? [];

// 3. GET /statistics/inventory?threshold= -> [{ productId, name, stock, status }]
export const getInventoryStats = async (threshold = 10) =>
  unwrap(await api.get("/statistics/inventory", { params: { threshold } })) ?? [];

// 4. GET /statistics/best-sellers?limit= -> [{ productId, name, totalSold, revenue }]
export const getBestSellers = async (limit = 5) =>
  unwrap(await api.get("/statistics/best-sellers", { params: { limit } })) ?? [];

// 5. GET /statistics/category-revenue | /statistics/brand-revenue -> [{ id, name, revenue, quantitySold }]
export const getCategoryRevenue = async () => unwrap(await api.get("/statistics/category-revenue")) ?? [];
export const getBrandRevenue = async () => unwrap(await api.get("/statistics/brand-revenue")) ?? [];
