// Tiện ích cho trang Tổng quan (thống kê)

const p2 = (x) => String(x).padStart(2, "0");

// Date -> "yyyy-MM-ddTHH:mm:ss" (LocalDateTime cho @DateTimeFormat ISO.DATE_TIME)
export const isoLocal = (d) =>
    `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}T${p2(d.getHours())}:${p2(d.getMinutes())}:${p2(d.getSeconds())}`;

const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

// Khoảng thời gian cho bộ lọc đầu trang: trả { from, to, prevFrom, prevTo }
// Kỳ trước có cùng độ dài, kết thúc ngay trước "from" (VD 7 ngày: 7 ngày liền trước).
export function rangeOf(key, now = new Date()) {
  const to = now;
  const days = { today: 1, "7d": 7, "30d": 30 }[key];
  if (days) {
    const from = startOfDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() - (days - 1)));
    const prevFrom = new Date(from.getFullYear(), from.getMonth(), from.getDate() - days);
    const prevTo = new Date(from.getTime() - 1000);
    return { from, to, prevFrom, prevTo };
  }
  // Năm nay: so với cùng kỳ năm trước (01/01 -> cùng ngày giờ năm ngoái)
  const from = new Date(now.getFullYear(), 0, 1);
  const prevFrom = new Date(now.getFullYear() - 1, 0, 1);
  const prevTo = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate(), now.getHours(), now.getMinutes());
  return { from, to, prevFrom, prevTo };
}

export const RANGES = [
  { key: "today", label: "Hôm nay" },
  { key: "7d", label: "7 ngày" },
  { key: "30d", label: "30 ngày" },
  { key: "year", label: "Năm nay" },
];

// Cấu hình biểu đồ doanh thu theo DAY / MONTH / YEAR
export const CHART_MODES = {
  DAY: { label: "Ngày", sub: "30 ngày gần nhất", count: 30 },
  MONTH: { label: "Tháng", sub: "12 tháng gần nhất", count: 12 },
  YEAR: { label: "Năm", sub: "5 năm gần nhất", count: 5 },
};

// Danh sách khóa kỳ liên tiếp (khớp định dạng BE: yyyy-MM-dd | yyyy-MM | yyyy)
export function periodKeys(mode, now = new Date()) {
  const { count } = CHART_MODES[mode];
  const keys = [];
  for (let i = count - 1; i >= 0; i--) {
    if (mode === "DAY") {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      keys.push(`${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`);
    } else if (mode === "MONTH") {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      keys.push(`${d.getFullYear()}-${p2(d.getMonth() + 1)}`);
    } else {
      keys.push(String(now.getFullYear() - i));
    }
  }
  return keys;
}

export function chartRange(mode, now = new Date()) {
  const keys = periodKeys(mode, now);
  const first = keys[0];
  let from;
  if (mode === "DAY") from = new Date(`${first}T00:00:00`);
  else if (mode === "MONTH") from = new Date(`${first}-01T00:00:00`);
  else from = new Date(Number(first), 0, 1);
  return { keys, from, to: now };
}

// Nhãn trục X: "2026-10-24" -> "24/10", "2026-10" -> "10/26", "2026" -> "2026"
export function periodLabel(key, mode) {
  if (mode === "DAY") return `${key.slice(8, 10)}/${key.slice(5, 7)}`;
  if (mode === "MONTH") return `${key.slice(5, 7)}/${key.slice(2, 4)}`;
  return key;
}

// Ghép dữ liệu BE vào đủ các kỳ (kỳ không có đơn = 0)
export function fillSeries(keys, rows = []) {
  const map = new Map(rows.map((r) => [r.period, r]));
  return keys.map((k) => ({
    period: k,
    revenue: Number(map.get(k)?.totalRevenue ?? 0),
    orders: Number(map.get(k)?.totalOrders ?? 0),
  }));
}

export const sumBy = (rows, f) => rows.reduce((t, r) => t + Number(f(r) ?? 0), 0);

// % thay đổi so với kỳ trước, null nếu kỳ trước = 0
export const pctChange = (cur, prev) => (prev ? ((cur - prev) / prev) * 100 : null);

// 1248500000 -> "1,2 tỷ";  140000000 -> "140 tr"
export function compactVnd(n) {
  const v = Number(n) || 0;
  const fmt = (x, d) => new Intl.NumberFormat("vi-VN", { maximumFractionDigits: d }).format(x);
  if (v >= 1e9) return `${fmt(v / 1e9, 1)} tỷ`;
  if (v >= 1e6) return `${fmt(v / 1e6, v >= 1e8 ? 0 : 1)} tr`;
  if (v >= 1e3) return `${fmt(v / 1e3, 0)}k`;
  return fmt(v, 0);
}

// Giá trị "đẹp" cho trục Y
export function niceMax(v) {
  if (v <= 0) return 1;
  const exp = 10 ** Math.floor(Math.log10(v));
  const f = v / exp;
  const nice = f <= 1 ? 1 : f <= 2 ? 2 : f <= 4 ? 4 : f <= 5 ? 5 : 10;
  return nice * exp;
}

export function downloadCsv(filename, rows) {
  const csv = rows
      .map((r) => r.map((cell) => `"${String(cell ?? "").replace(/"/g, '""')}"`).join(","))
      .join("\n");
  const url = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

// ===== Trang Thống kê =====

// Date -> "yyyy-MM-dd" (LocalDate cho @DateTimeFormat ISO.DATE)
export const isoDate = (d) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;

const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

export const STAT_RANGES = [
  { key: "7d", label: "7 ngày" },
  { key: "30d", label: "30 ngày" },
  { key: "month", label: "Tháng này" },
  { key: "year", label: "Năm nay" },
  { key: "all", label: "Toàn thời gian" },
  { key: "custom", label: "Tùy chọn" },
];

// Khoảng ngày cho trang Thống kê -> { from, to } dạng "yyyy-MM-dd" (undefined = không giới hạn)
export function statDates(key, custom = {}, now = new Date()) {
  const today = startOfDay(now);
  switch (key) {
    case "7d":
      return { from: isoDate(addDays(today, -6)), to: isoDate(today) };
    case "30d":
      return { from: isoDate(addDays(today, -29)), to: isoDate(today) };
    case "month":
      return { from: isoDate(new Date(today.getFullYear(), today.getMonth(), 1)), to: isoDate(today) };
    case "year":
      return { from: isoDate(new Date(today.getFullYear(), 0, 1)), to: isoDate(today) };
    case "custom":
      return { from: custom.from || undefined, to: custom.to || undefined };
    default:
      return { from: undefined, to: undefined };
  }
}

// Số ngày giữa hai "yyyy-MM-dd" (gồm cả hai đầu)
export const spanDays = (from, to) => Math.round((new Date(to) - new Date(from)) / 86400000) + 1;

// Các khóa kỳ liên tiếp từ from -> to (khớp định dạng BE)
export function keysBetween(mode, from, to) {
  const [fy, fm, fd] = from.split("-").map(Number);
  const [ty, tm, td] = to.split("-").map(Number);
  const keys = [];
  if (mode === "DAY") {
    const end = new Date(ty, tm - 1, td);
    for (let d = new Date(fy, fm - 1, fd); d <= end; d = addDays(d, 1)) {
      keys.push(`${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`);
    }
  } else if (mode === "MONTH") {
    let y = fy;
    let m = fm;
    while (y < ty || (y === ty && m <= tm)) {
      keys.push(`${y}-${p2(m)}`);
      m += 1;
      if (m > 12) {
        m = 1;
        y += 1;
      }
    }
  } else {
    for (let y = fy; y <= ty; y++) keys.push(String(y));
  }
  return keys;
}

// Nhãn đầy đủ: "2026-10-24" -> "24/10/2026", "2026-10" -> "10/2026"
export function periodFull(key, mode) {
  if (mode === "DAY") return `${key.slice(8, 10)}/${key.slice(5, 7)}/${key.slice(0, 4)}`;
  if (mode === "MONTH") return `${key.slice(5, 7)}/${key.slice(0, 4)}`;
  return key;
}