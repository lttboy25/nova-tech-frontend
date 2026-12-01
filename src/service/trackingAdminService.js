// src/service/trackingAdminService.js
// Nếu bạn đã có axios instance dùng chung (cái statisticsService đang dùng),
// hãy thay 8 dòng đầu bằng: import http from "./...";  và đổi đường dẫn thành "/admin/tracking/...".
import axios from "axios";
import { API_URL } from "../config/env";
import { getAccessToken } from "../utils/token";
import { unwrap } from "../utils/apiResponse";

const http = axios.create({
  baseURL: `${API_URL}/admin/tracking`,
  withCredentials: true});
http.interceptors.request.use((cfg) => {
    const token = getAccessToken();
    if (token) cfg.headers.Authorization = `Bearer ${token}`;
    return cfg;
});

const get = async (path, params) => unwrap(await http.get(path, { params }));

export const getOverview = (days) => get("/overview", { days });
export const getTopProducts = (days, limit = 10) => get("/top-products", { days, limit });
export const getHotOutOfStock = (days, limit = 10) => get("/hot-out-of-stock", { days, limit });
export const getSearchKeywords = (days, limit = 10) => get("/search-keywords", { days, limit });
export const getZeroResultSearches = (days, limit = 10) => get("/zero-result-searches", { days, limit });

// Trả { [productId]: số người xem }
export const getProductViews = (ids, days = 7) =>
    get("/product-views", { ids: ids.join(","), days });