import { Circle, CircleCheck } from 'lucide-react';
import { getPasswordStrength, PASSWORD_RULES } from '../utils/password';

const BAR_COLOR = { 1: 'bg-red-600', 2: 'bg-amber-500', 3: 'bg-green-500', 4: 'bg-green-800' };

// Thanh độ mạnh 4 mức + checklist điều kiện mật khẩu
export default function PasswordStrength({ password }) {
  const { score, label } = getPasswordStrength(password);
  return (
    <div className="mt-3">
      <div className="flex items-center gap-3">
        <div className="flex flex-1 gap-1.5">
          {[1, 2, 3, 4].map((i) => (
            <span key={i} className={`h-1 flex-1 rounded-full ${i <= score ? BAR_COLOR[score] : 'bg-gray-200'}`} />
          ))}
        </div>
        <span className="shrink-0 text-xs text-gray-600">Độ mạnh: {label}</span>
      </div>
      <ul className="mt-3 space-y-1.5">
        {PASSWORD_RULES.map((r) => {
          const ok = r.test(password);
          const Icon = ok ? CircleCheck : Circle;
          return (
            <li key={r.key} className={`flex items-center gap-2 text-xs ${ok ? 'text-green-700' : 'text-gray-500'}`}>
              <Icon size={16} strokeWidth={1.5} className={ok ? 'text-green-600' : 'text-gray-400'} />
              {r.label}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
