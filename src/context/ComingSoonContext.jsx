import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Construction, X } from 'lucide-react';

/**
 * Modal dùng chung cho các chức năng CHƯA hoàn thiện ("Chức năng đang được phát triển").
 *
 * Cách dùng trong bất kỳ component nào (bên trong <ComingSoonProvider>, đã bọc ở App.jsx):
 *   const comingSoon = useComingSoon();
 *   <button onClick={() => comingSoon('Mã giảm giá')}>Áp dụng</button>
 *   comingSoon({ feature: 'Thông báo khi có hàng', message: 'Nội dung riêng nếu muốn' });
 */

// Không có Provider bọc ngoài (vd App.jsx chưa sửa) -> tự gắn 1 modal riêng vào <body>, vẫn hoạt động bình thường
const ComingSoonContext = createContext(null);

let standaloneOpen = null;
function openStandalone(arg) {
  if (!standaloneOpen) {
    const host = document.createElement('div');
    host.id = 'coming-soon-root';
    document.body.appendChild(host);
    let setter = null;
    const pending = [];
    function Host() {
      const [info, setInfo] = useState(null);
      useEffect(() => {
        setter = setInfo;
        pending.splice(0).forEach((a) => setInfo(a));
      }, []);
      return <ComingSoonModal info={info} onClose={() => setInfo(null)} />;
    }
    createRoot(host).render(<Host />);
    standaloneOpen = (a) => (setter ? setter(a) : pending.push(a));
  }
  standaloneOpen(typeof arg === 'string' ? { feature: arg } : { ...(arg || {}) });
}

export function useComingSoon() {
  return useContext(ComingSoonContext) ?? openStandalone;
}

function ComingSoonModal({ info, onClose }) {
  const okRef = useRef(null);

  useEffect(() => {
    if (!info) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    okRef.current?.focus();
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [info, onClose]);

  if (!info) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-gray-900/40 p-4" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="coming-soon-title"
        aria-describedby="coming-soon-desc"
        onMouseDown={(e) => e.stopPropagation()}
        className="relative w-full max-w-[400px] rounded-2xl bg-white p-6 text-center shadow-[0_20px_50px_rgba(15,23,42,0.25)]"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng"
          className="absolute right-3 top-3 flex size-9 items-center justify-center rounded-full text-gray-500 hover:bg-gray-100 hover:text-gray-900"
        >
          <X size={18} />
        </button>

        <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-amber-50 text-amber-600">
          <Construction size={26} strokeWidth={1.75} aria-hidden="true" />
        </span>
        <h2 id="coming-soon-title" className="mt-4 text-lg font-semibold text-gray-900">
          Chức năng đang được phát triển
        </h2>
        {info.feature && (
          <p className="mt-1 text-sm font-medium text-green-700">{info.feature}</p>
        )}
        <p id="coming-soon-desc" className="mt-3 text-sm leading-6 text-gray-600">
          {info.message ||
            'Tính năng này sẽ sớm có mặt trên NOVATECH. Cảm ơn bạn đã quan tâm và thông cảm cho sự bất tiện này!'}
        </p>

        <button
          ref={okRef}
          type="button"
          onClick={onClose}
          className="mt-6 h-11 w-full rounded-xl bg-green-600 text-sm font-semibold text-white hover:bg-green-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-green-500/40"
        >
          Đã hiểu
        </button>
      </div>
    </div>
  );
}

export function ComingSoonProvider({ children }) {
  const [info, setInfo] = useState(null);

  // comingSoon('Tên chức năng') hoặc comingSoon({ feature, message })
  const open = useCallback((arg) => {
    setInfo(typeof arg === 'string' ? { feature: arg } : { ...(arg || {}) });
  }, []);
  const close = useCallback(() => setInfo(null), []);

  const value = useMemo(() => open, [open]);

  return (
    <ComingSoonContext.Provider value={value}>
      {children}
      <ComingSoonModal info={info} onClose={close} />
    </ComingSoonContext.Provider>
  );
}
