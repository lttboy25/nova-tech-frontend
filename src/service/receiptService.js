import { unwrapResponse } from "./unwrapResponse";
import api from "./axiosClient";

// API_URL đã chứa context-path /api; ReceiptController map /v1/receipts.
const BASE = "/v1/receipts";

export const getReceiptByOrder = async (orderId) => {
  const response = await api.get(`${BASE}/orders/${encodeURIComponent(orderId)}`);
  return unwrapResponse(response);
};

export const getAdminReceipts = async ({ fromDate, toDate, page = 0, size = 10 } = {}) => {
  const params = { page, size };
  if (fromDate) params.fromDate = fromDate;
  if (toDate) params.toDate = toDate;
  const response = await api.get(BASE, { params });
  return unwrapResponse(response);
};

// BE chỉ hỗ trợ dữ liệu hóa đơn/in dạng JSON; chưa có endpoint PDF.
// Dùng hộp thoại in của trình duyệt để in hoặc chọn "Save as PDF".
export const printReceipt = () => window.print();
