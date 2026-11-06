import { compactVnd } from "../../utils/stats";

// Danh sách thanh ngang: Doanh thu theo danh mục / thương hiệu
export default function HBarList({ rows, empty = "Chưa có dữ liệu." }) {
  if (!rows.length) return <p className="py-8 text-center text-sm text-gray-500">{empty}</p>;
  const max = Math.max(...rows.map((r) => Number(r.revenue) || 0), 1);
  return (
    <ul className="space-y-3">
      {rows.map((r) => {
        const v = Number(r.revenue) || 0;
        return (
          <li key={r.id ?? r.name} className="grid grid-cols-[minmax(80px,120px)_1fr_auto] items-center gap-3 text-sm">
            <span className="truncate text-gray-700" title={r.name}>{r.name}</span>
            <span className="h-2 overflow-hidden rounded-full bg-gray-100">
              <span className="block h-full rounded-full bg-green-600" style={{ width: `${Math.max((v / max) * 100, 1.5)}%` }} />
            </span>
            <span className="w-16 text-right font-semibold text-gray-900">{compactVnd(v)}</span>
          </li>
        );
      })}
    </ul>
  );
}
