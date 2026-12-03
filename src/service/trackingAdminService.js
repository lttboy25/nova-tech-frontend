// src/service/trackingAdminService.js
import axiosClient from "./axiosClient";
import { unwrap } from "../utils/apiResponse";

const get = async (path, params) =>
  unwrap(await axiosClient.get(`/admin/tracking${path}`, { params }));

export const getOverview = (days) => get("/overview", { days });
export const getTopProducts = (days, limit = 10) => get("/top-products", { days, limit });
export const getHotOutOfStock = (days, limit = 10) => get("/hot-out-of-stock", { days, limit });
export const getSearchKeywords = (days, limit = 10) => get("/search-keywords", { days, limit });
export const getZeroResultSearches = (days, limit = 10) => get("/zero-result-searches", { days, limit });
export const getLowCartRate = (days, limit = 10, minViewers = 5) => get("/low-cart-rate", { days, limit, minViewers });

// Trả { [productId]: { score, viewers, cartAdders, buyers, views, people } } (điểm: xem 1, thêm giỏ 3, mua 5)
export const getProductInterest = (ids, days = 7) =>
    get("/product-interest", { ids: ids.join(","), days });