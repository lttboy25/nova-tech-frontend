const TONES = {
  success: { box: 'bg-green-50 text-green-700', dot: 'bg-green-600' },
  danger: { box: 'bg-red-50 text-red-600', dot: 'bg-red-600' },
  neutral: { box: 'bg-gray-100 text-gray-600', dot: 'bg-gray-400' },
};

export default function StatusPill({ tone = 'neutral', children }) {
  const t = TONES[tone];
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${t.box}`}>
      <span className={`size-1.5 rounded-full ${t.dot}`} />
      {children}
    </span>
  );
}
