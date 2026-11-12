const TONES = {
  CREATE: 'bg-green-50 text-green-700',
  UPDATE: 'bg-sky-50 text-sky-700',
  DELETE: 'bg-red-50 text-red-600',
};
const DOTS = { CREATE: 'bg-green-600', UPDATE: 'bg-sky-600', DELETE: 'bg-red-600' };

// CREATE xanh lá, UPDATE xanh dương, DELETE đỏ, LOGIN/LOGOUT xám
export default function ActionBadge({ action }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${TONES[action] ?? 'bg-gray-100 text-gray-600'}`}>
      <span className={`size-1.5 rounded-full ${DOTS[action] ?? 'bg-gray-400'}`} />
      {action || '—'}
    </span>
  );
}
