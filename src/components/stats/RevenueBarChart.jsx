import { useState } from "react";
import { compactVnd, niceMax, periodLabel } from "../../utils/stats";
import { formatCurrency } from "../../utils/format";

// Biểu đồ cột doanh thu (SVG, co giãn theo chiều ngang)
export default function RevenueBarChart({ series, mode }) {
  const [hover, setHover] = useState(null);
  const W = 640;
  const H = 240;
  const pad = { l: 46, r: 8, t: 12, b: 26 };
  const innerW = W - pad.l - pad.r;
  const innerH = H - pad.t - pad.b;
  const max = niceMax(Math.max(0, ...series.map((s) => s.revenue)));
  const step = innerW / Math.max(series.length, 1);
  const barW = Math.max(4, Math.min(28, step * 0.6));
  const ticks = [0, 0.25, 0.5, 0.75, 1];
  // Nhiều cột (30 ngày) thì chỉ ghi nhãn cách quãng
  const labelEvery = series.length > 15 ? Math.ceil(series.length / 10) : 1;
  const h = hover != null ? series[hover] : null;

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Biểu đồ doanh thu">
        {ticks.map((t) => {
          const y = pad.t + innerH * (1 - t);
          return (
            <g key={t}>
              <line x1={pad.l} x2={W - pad.r} y1={y} y2={y} stroke="#E5E7EB" strokeDasharray={t ? "0" : "0"} />
              <text x={pad.l - 6} y={y + 3} textAnchor="end" className="fill-gray-400 text-[10px]">
                {compactVnd(max * t)}
              </text>
            </g>
          );
        })}
        {series.map((s, i) => {
          const bh = (s.revenue / max) * innerH;
          const x = pad.l + step * i + (step - barW) / 2;
          return (
            <g key={s.period} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
              <rect x={pad.l + step * i} y={pad.t} width={step} height={innerH} fill="transparent" />
              <rect
                x={x}
                y={pad.t + innerH - bh}
                width={barW}
                height={Math.max(bh, s.revenue ? 1 : 0)}
                rx={3}
                className={hover === i ? "fill-green-700" : "fill-green-600"}
              />
              {i % labelEvery === 0 && (
                <text x={x + barW / 2} y={H - 8} textAnchor="middle" className="fill-gray-500 text-[10px]">
                  {periodLabel(s.period, mode)}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      {h && (
        <div
          className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-lg bg-gray-900 px-3 py-2 text-xs text-white shadow-pop"
          style={{ left: `${((pad.l + step * hover + step / 2) / W) * 100}%` }}
        >
          <p className="font-semibold">{periodLabel(h.period, mode)}</p>
          <p>{formatCurrency(h.revenue)}</p>
          <p className="text-gray-300">{h.orders} đơn</p>
        </div>
      )}
    </div>
  );
}
