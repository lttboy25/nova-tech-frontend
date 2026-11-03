import api from "./api";

// ReceiptController nằm ở /api/v1/receipts (cộng context-path /api của BE)
const BASE = "/api/v1/receipts";

// GET ?orderId= -> ReceiptResponseDTO của đơn (chỉ có khi đã thanh toán)
export const getReceiptByOrder = async (orderId) => {
  const response = await api.get(BASE, { params: { orderId } });
  return response.data;
};

// GET /admin?fromDate=&toDate=&page=&size= -> Page<ReceiptResponseDTO>
export const getAdminReceipts = async ({
  fromDate,
  toDate,
  page = 0,
  size = 10,
} = {}) => {
  const params = { page, size };
  if (fromDate && toDate) {
    params.fromDate = fromDate;
    params.toDate = toDate;
  }
  const response = await api.get(`${BASE}/admin`, { params });
  return response.data;
};

// GET /{receiptId}/pdf -> mở file PDF ở tab mới
export const openReceiptPdf = async (receiptId) => {
  // Mở tab trước để trình duyệt không chặn popup
  const tab = window.open("", "_blank");
  try {
    const response = await api.get(`${BASE}/${receiptId}/pdf`, {
      responseType: "blob",
    });
    const url = URL.createObjectURL(
      new Blob([response.data], { type: "application/pdf" }),
    );
    if (tab) tab.location.href = url;
    else window.location.href = url;
  } catch (err) {
    tab?.close();
    throw err;
  }
};
