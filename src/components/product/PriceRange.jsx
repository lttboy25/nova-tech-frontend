import { useEffect, useRef, useState } from 'react';
import { formatPrice } from '/src/utils/product.js';


export const PRICE_MAX = 100_000_000;
const STEP = 500_000;
const QUICK = [
  { label: 'Dưới 5 triệu', min: 0, max: 5_000_000 },
  { label: '5–15 triệu', min: 5_000_000, max: 15_000_000 },
  { label: '15–30 triệu', min: 15_000_000, max: 30_000_000 },
  { label: 'Trên 30 triệu', min: 30_000_000, max: PRICE_MAX },
];

// Thumb của <input type=range>: track trong suốt, chỉ thumb nhận chuột
const THUMB =
  'pointer-events-none absolute left-0 top-1/2 h-0 w-full -translate-y-1/2 appearance-none bg-transparent ' +
  '[&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:cursor-pointer ' +
  '[&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 ' +
  '[&::-webkit-slider-thumb]:border-green-600 [&::-webkit-slider-thumb]:bg-white ' +
  '[&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:cursor-pointer ' +
  '[&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-green-600 [&::-moz-range-thumb]:bg-white';

function MoneyInput({ label, value, onCommit }) {
  const [text, setText] = useState(null); // null = đang hiển thị dạng đã định dạng
  const finish = () => {
    if (text !== null) onCommit(Math.min(PRICE_MAX, Math.max(0, Number(text.replace(/\D/g, '')) || 0)));
    setText(null);
  };
  return (
    <label className="block flex-1">
      <span className="text-xs text-gray-500">{label}</span>
      <input
        inputMode="numeric"
        value={text ?? formatPrice(value)}
        onFocus={() => setText(String(value))}
        onChange={(e) => setText(e.target.value)}
        onBlur={finish}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        className="mt-1 h-10 w-full rounded-lg border border-gray-300 px-3 text-sm focus:border-green-600 focus:outline-none focus:ring-2 focus:ring-green-500/25"
      />
    </label>
  );
}

/** min/max: số hoặc '' (không giới hạn). onCommit({ min, max }) được gọi sau khi người dùng ngừng kéo. */
export default function PriceRange({ min, max, onCommit }) {
  const [lo, setLo] = useState(Number(min) || 0);
  const [hi, setHi] = useState(Number(max) || PRICE_MAX);
  const timer = useRef();

  useEffect(() => { setLo(Number(min) || 0); setHi(Number(max) || PRICE_MAX); }, [min, max]);
  useEffect(() => () => clearTimeout(timer.current), []);

  const commit = (a, b, delay = 500) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => onCommit({ min: a > 0 ? a : '', max: b < PRICE_MAX ? b : '' }), delay);
  };
  const set = (a, b, delay) => { setLo(a); setHi(b); commit(a, b, delay); };

  return (
    <div>
      <div className="relative mx-2 mt-3 h-4">
        <div className="absolute left-0 top-1/2 h-1 w-full -translate-y-1/2 rounded bg-gray-200" />
        <div className="absolute top-1/2 h-1 -translate-y-1/2 rounded bg-green-600"
          style={{ left: `${(lo / PRICE_MAX) * 100}%`, width: `${((hi - lo) / PRICE_MAX) * 100}%` }} />
        <input type="range" aria-label="Giá thấp nhất" min={0} max={PRICE_MAX} step={STEP} value={lo} className={THUMB}
          onChange={(e) => set(Math.min(Number(e.target.value), hi - STEP), hi)} />
        <input type="range" aria-label="Giá cao nhất" min={0} max={PRICE_MAX} step={STEP} value={hi} className={THUMB}
          onChange={(e) => set(lo, Math.max(Number(e.target.value), lo + STEP))} />
      </div>
      <div className="mt-4 flex gap-3">
        <MoneyInput label="Từ" value={lo} onCommit={(v) => set(Math.min(v, hi), hi, 0)} />
        <MoneyInput label="Đến" value={hi} onCommit={(v) => set(lo, Math.max(v, lo), 0)} />
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        {QUICK.map((q) => (
          <button key={q.label} type="button" onClick={() => set(q.min, q.max, 0)}
            className="rounded-lg border border-gray-300 px-2 py-1.5 text-xs text-gray-700 hover:border-green-600 hover:text-green-700">{q.label}</button>
        ))}
      </div>
    </div>
  );
}
