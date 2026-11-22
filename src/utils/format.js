// "Nguyễn Văn An" -> "NA"
export function getInitials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

// 38990000 -> "38.990.000₫"
export const formatCurrency = (n) => `${new Intl.NumberFormat('vi-VN').format(n)}₫`;

// "2026-03-15T09:12:00" -> "15/03/2026 09:12"
export function formatDateTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const p = (x) => String(x).padStart(2, '0');
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

// "an.nguyen@gmail.com" -> "an***@gmail.com"
export function maskEmail(email = '') {
  const [local = '', domain = ''] = email.split('@');
  if (!domain) return email;
  return `${local.length <= 2 ? local[0] || '' : local.slice(0, 2)}***@${domain}`;
}

// 272 -> "04:32"
export const formatMmSs = (s) =>
  `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

export const PHONE_REGEX = /^(0|\+84)\d{9}$/; // sau khi bỏ khoảng trắng
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const GMAIL_REGEX = /^[A-Za-z0-9._%+-]+@gmail\.com$/;

// "2026-11-05" hoặc [2026, 11, 5] (LocalDate của BE) -> "05/11/2026"
// Không dùng new Date() để tránh lệch ngày theo múi giờ
export function formatDate(value) {
  if (!value) return '';
  if (Array.isArray(value)) {
    const [y, m, d] = value;
    return `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`;
  }
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value));
  return m ? `${m[3]}/${m[2]}/${m[1]}` : '';
}
