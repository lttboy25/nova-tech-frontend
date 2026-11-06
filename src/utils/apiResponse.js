// BE (Payment/Shipping/Thống kê) bọc kết quả trong Response<T>:
//   { success, status, message, data, errors, timestamp }
// Một số API cũ còn dùng { code, message, result } -> đọc cả hai cho chắc.
export const unwrap = (response) => {
  const body = response?.data ?? {};
  return body.data !== undefined ? body.data : body.result;
};

// Spring Page<T> có 2 kiểu JSON tùy cấu hình:
//   PageImpl:  { content, number, size, totalElements, totalPages }
//   PagedModel (VIA_DTO): { content, page: { number, size, totalElements, totalPages } }
// -> chuẩn hóa về 1 dạng cho Pagination dùng.
export const toPage = (raw) => {
  const p = raw?.page && typeof raw.page === "object" ? raw.page : raw ?? {};
  return {
    content: raw?.content ?? [],
    number: p.number ?? 0,
    size: p.size ?? 10,
    totalElements: p.totalElements ?? 0,
    totalPages: p.totalPages ?? 0,
  };
};

// Bỏ các tham số rỗng để không gửi "?status=" lên BE
export const cleanParams = (params) =>
  Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== ""),
  );
