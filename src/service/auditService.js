import api from './axiosClient';

// BE: AuditLogController (/audit-logs) – chỉ MANAGER.
//  GET /audit-logs?userId&action&from&to&page&size   (from/to dạng ISO yyyy-MM-ddTHH:mm:ss)
//  GET /audit-logs/{logId}
//  GET /audit-logs/ip/{ip}?page&size                 (chỉ lọc theo IP, khớp chính xác)
// Khung response BE đã đổi { code, result } -> { success, status, data }: đọc cả hai.
const payload = (res) => res.data?.data ?? res.data?.result;
const toList = (d) => (Array.isArray(d) ? d : d?.content ?? []);

// Chuẩn hóa field – tên field BE khác thì chỉ sửa ở đây. Các field tùy chọn (null nếu BE chưa có):
// userName, role, userAgent, endpoint, before/after (dữ liệu trước/sau khi thay đổi)
export function normalizeLog(l) {
  return {
    id: l.logId ?? l.id,
    userId: l.userId ?? null,
    userEmail: l.userEmail ?? l.email ?? '',
    userName: l.userFullName ?? l.fullName ?? l.userName ?? '',
    role: l.role ?? l.userRole ?? null,
    action: l.action ?? '',
    entity: l.entityName ?? l.entity ?? '',
    description: l.description ?? '',
    ip: l.ipAddress ?? l.ip ?? '',
    userAgent: l.userAgent ?? null,
    endpoint: l.endpoint ?? (l.httpMethod && l.path ? `${l.httpMethod} ${l.path}` : l.requestUri ?? null),
    before: l.oldData ?? l.oldValue ?? l.before ?? null,
    after: l.newData ?? l.newValue ?? l.after ?? null,
    createdAt: l.createdAt ?? l.createAt ?? l.timestamp ?? null,
  };
}

// Page<T> của Spring có 2 dạng JSON: PageImpl { content, totalElements, ... } hoặc PagedModel { content, page: { totalElements, ... } }
const toPage = (p) => {
  const meta = p?.page && typeof p.page === 'object' ? p.page : p ?? {};
  const content = toList(p).map(normalizeLog);
  return {
    content,
    totalElements: meta.totalElements ?? content.length,
    totalPages: meta.totalPages ?? 1,
    number: meta.number ?? 0,
  };
};

// Một trang. Nếu có ip -> dùng endpoint riêng của IP (endpoint đó không có các bộ lọc khác)
export function fetchLogs({ ip, userId, action, from, to, page = 0, size = 20 }) {
  const request = ip
    ? api.get(`/audit-logs/ip/${encodeURIComponent(ip)}`, { params: { page, size } })
    : api.get('/audit-logs', { params: { userId, action, from, to, page, size } });
  return request.then((res) => toPage(payload(res)));
}

// Gom nhiều trang (100 dòng/trang) tới tối đa `cap` bản ghi – dùng khi cần tìm/lọc phía FE hoặc xuất CSV
export async function fetchAllLogs(filters, cap = 1000) {
  const PAGE_SIZE = 100;
  const items = [];
  let total = 0;
  let totalPages = 1;
  for (let page = 0; page < totalPages && items.length < cap; page++) {
    const p = await fetchLogs({ ...filters, page, size: PAGE_SIZE });
    items.push(...p.content);
    total = p.totalElements;
    totalPages = p.totalPages;
  }
  return { items: items.slice(0, cap), total, truncated: total > cap };
}

export const getLog = (id) => api.get(`/audit-logs/${id}`).then((res) => normalizeLog(payload(res)));