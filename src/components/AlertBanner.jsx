import { CircleAlert, TriangleAlert } from 'lucide-react';

const STYLES = {
  error: { box: 'border-red-200 bg-red-50', icon: CircleAlert, color: 'text-red-600' },
  warning: { box: 'border-amber-200 bg-amber-50', icon: TriangleAlert, color: 'text-amber-500' },
};

export default function AlertBanner({ type = 'error', children }) {
  const s = STYLES[type];
  const Icon = s.icon;
  return (
    <div role="alert" className={`mb-5 flex items-start gap-3 rounded-lg border px-4 py-3 text-sm text-gray-900 ${s.box}`}>
      <Icon size={20} strokeWidth={1.5} className={`mt-0.5 shrink-0 ${s.color}`} />
      <span>{children}</span>
    </div>
  );
}
