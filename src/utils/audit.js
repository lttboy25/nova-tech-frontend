// Tiện ích cho trang Nhật ký hệ thống
const p2 = (n) => String(n).padStart(2, '0');

// LocalDateTime của BE có thể là chuỗi "2026-10-24T10:21:07.123" hoặc mảng [y,m,d,h,mi,s,...].
// Tách bằng regex (không dùng new Date) để không bị lệch múi giờ.
function parseLocal(value) {
  if (!value) return null;
  if (Array.isArray(value)) {
    const [y, m, d, h = 0, mi = 0, s = 0] = value;
    return { y, m, d, h, mi, s };
  }
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?/.exec(String(value));
  return m ? { y: +m[1], m: +m[2], d: +m[3], h: +(m[4] ?? 0), mi: +(m[5] ?? 0), s: +(m[6] ?? 0) } : null;
}

// -> "24/10/2026 10:21:07"
export function formatTimestamp(value) {
  const t = parseLocal(value);
  return t ? `${p2(t.d)}/${p2(t.m)}/${t.y} ${p2(t.h)}:${p2(t.mi)}:${p2(t.s)}` : '';
}

// -> "2026-10-24" (để so khớp với <input type="date">)
export function toDateKey(value) {
  const t = parseLocal(value);
  return t ? `${t.y}-${p2(t.m)}-${p2(t.d)}` : '';
}

export const AUDIT_ACTIONS = ['CREATE', 'UPDATE', 'DELETE', 'LOGIN', 'LOGOUT'];

export const ROLE_LABEL = { CUSTOMER: 'Khách hàng', MANAGER: 'Quản trị viên', GUEST: 'Khách' };

export const shortId = (id) => String(id ?? '').slice(0, 8).toUpperCase();

const IP_REGEX = /^[0-9a-fA-F:.]{2,45}$/;
export const isValidIp = (v) => IP_REGEX.test(v);

// Xuất CSV (có BOM để Excel đọc đúng tiếng Việt)
export function downloadCsv(filename, header, rows) {
  const esc = (cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`;
  const csv = [header, ...rows].map((r) => r.map(esc).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
