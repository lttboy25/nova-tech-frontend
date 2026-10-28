import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { CircleAlert, CircleCheck, X } from 'lucide-react';

const ToastContext = createContext(null);

const KINDS = {
  success: { box: 'border-green-200 bg-green-50', icon: CircleCheck, color: 'text-green-600' },
  error: { box: 'border-red-200 bg-red-50', icon: CircleAlert, color: 'text-red-600' },
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const remove = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), []);

  const push = useCallback(
    (kind, title, description) => {
      const id = Date.now() + Math.random();
      setToasts((t) => [...t, { id, kind, title, description }]);
      setTimeout(() => remove(id), 4000);
    },
    [remove]
  );

  const api = useMemo(
    () => ({
      success: (title, description) => push('success', title, description),
      error: (title, description) => push('error', title, description),
    }),
    [push]
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="pointer-events-none fixed right-4 top-4 z-[100] flex w-[360px] max-w-[calc(100vw-2rem)] flex-col gap-3">
        {toasts.map(({ id, kind, title, description }) => {
          const k = KINDS[kind];
          const Icon = k.icon;
          return (
            <div key={id} role="status" className={`pointer-events-auto flex items-start gap-3 rounded-xl border p-4 shadow-pop ${k.box}`}>
              <Icon size={22} strokeWidth={1.5} className={`mt-0.5 shrink-0 ${k.color}`} />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-gray-900">{title}</p>
                {description && <p className="mt-0.5 text-sm text-gray-600">{description}</p>}
              </div>
              <button type="button" onClick={() => remove(id)} aria-label="Đóng" className="text-gray-500 hover:text-gray-700">
                <X size={18} strokeWidth={1.5} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast phải được dùng bên trong <ToastProvider>');
  return ctx;
}
