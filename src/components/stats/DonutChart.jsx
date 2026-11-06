// Biểu đồ tròn rỗng (donut) bằng stroke-dasharray
export default function DonutChart({ data, total, centerLabel = "đơn hàng", size = 160 }) {
  const r = 60;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <svg viewBox="0 0 160 160" width={size} height={size} role="img" aria-label="Biểu đồ đơn hàng theo trạng thái">
      <circle cx="80" cy="80" r={r} fill="none" stroke="#F3F4F6" strokeWidth="22" />
      {total > 0 &&
        data.map((d) => {
          const len = (d.value / total) * c;
          const el = (
            <circle
              key={d.key}
              cx="80"
              cy="80"
              r={r}
              fill="none"
              stroke={d.color}
              strokeWidth="22"
              strokeDasharray={`${len} ${c - len}`}
              strokeDashoffset={-offset}
              transform="rotate(-90 80 80)"
            />
          );
          offset += len;
          return el;
        })}
      <text x="80" y="80" textAnchor="middle" className="fill-gray-900 text-[26px] font-bold">
        {total}
      </text>
      <text x="80" y="100" textAnchor="middle" className="fill-gray-500 text-[11px]">
        {centerLabel}
      </text>
    </svg>
  );
}
