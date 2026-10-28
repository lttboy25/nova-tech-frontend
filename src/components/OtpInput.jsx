import { useRef } from 'react';

// value: mảng ký tự độ dài `length` (vd ['1','2','','','','']), onChange(mảng mới)
export default function OtpInput({ value, onChange, length = 6, error = false }) {
  const refs = useRef([]);
  const focus = (i) => refs.current[Math.max(0, Math.min(length - 1, i))]?.focus();

  const handleChange = (i, e) => {
    const digits = e.target.value.replace(/\D/g, '');
    if (!digits) return;
    const next = [...value];
    digits.split('').forEach((c, k) => {
      if (i + k < length) next[i + k] = c;
    });
    onChange(next);
    focus(i + digits.length);
  };

  const handleKeyDown = (i, e) => {
    if (e.key === 'Backspace') {
      e.preventDefault();
      const next = [...value];
      if (next[i]) {
        next[i] = '';
        onChange(next);
      } else if (i > 0) {
        next[i - 1] = '';
        onChange(next);
        focus(i - 1);
      }
    } else if (e.key === 'ArrowLeft') focus(i - 1);
    else if (e.key === 'ArrowRight') focus(i + 1);
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const digits = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, length);
    if (!digits) return;
    onChange(Array.from({ length }, (_, i) => digits[i] || ''));
    focus(digits.length);
  };

  return (
    <div className="flex justify-between gap-2" onPaste={handlePaste}>
      {Array.from({ length }, (_, i) => (
        <input
          key={i}
          ref={(el) => (refs.current[i] = el)}
          value={value[i] || ''}
          onChange={(e) => handleChange(i, e)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          onFocus={(e) => e.target.select()}
          inputMode="numeric"
          autoComplete={i === 0 ? 'one-time-code' : 'off'}
          aria-label={`Chữ số thứ ${i + 1}`}
          className={`h-12 w-full min-w-0 rounded-lg border bg-white text-center text-lg font-semibold text-gray-900 focus:border-green-600 focus:outline-none focus:ring-2 focus:ring-green-500/25 ${
            error ? 'border-red-600' : 'border-gray-300'
          }`}
        />
      ))}
    </div>
  );
}
