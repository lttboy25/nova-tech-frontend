import { useEffect, useRef, useState } from 'react';
import { Loader2, Sparkles, X } from 'lucide-react';
import api from '../../service/axiosClient';
import { useToast } from '../../context/ToastContext';

/**
 * Nút "Cập nhật dữ liệu AI": gọi POST /ai/admin/reindex (chỉ Manager).
 * BE nạp lại toàn bộ sản phẩm đang bán vào vector store cho Tư vấn AI, trả về số sản phẩm đã nạp.
 * Mỗi sản phẩm mất khoảng 0,5–1 giây (chờ tránh rate limit) nên có thể chạy vài chục giây.
 */
export default function AiReindexButton({ className = '' }) {
  const toast = useToast();
  const [confirming, setConfirming] = useState(false);
  const [running, setRunning] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const cancelRef = useRef(null);

  // Đếm giây khi đang chạy
  useEffect(() => {
    if (!running) return undefined;
    setSeconds(0);
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [running]);

  // Hộp xác nhận: Esc để đóng, khóa cuộn trang
  useEffect(() => {
    if (!confirming) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    cancelRef.current?.focus();
    const onKey = (e) => { if (e.key === 'Escape') setConfirming(false); };
    window.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', onKey); };
  }, [confirming]);

  const run = async () => {
    setConfirming(false);
    setRunning(true);
    try {
      const res = await api.post('/ai/admin/reindex', null, { timeout: 0 }); // có thể chạy lâu, không giới hạn thời gian
      const count = Number(res.data?.data ?? 0);
      if (count > 0) {
        toast.success('Đã cập nhật dữ liệu AI', `Nạp lại ${count} sản phẩm đang bán cho Tư vấn AI.`);
      } else {
        toast.error('Chưa nạp được sản phẩm nào', 'Có thể hệ thống đang tự nạp dữ liệu hoặc dịch vụ AI đang lỗi. Thử lại sau ít phút.');
      }
    } catch (err) {
      const status = err.response?.status;
      toast.error(
        'Không cập nhật được dữ liệu AI',
        status === 403 ? 'Chỉ tài khoản Manager được dùng chức năng này.' : err.response?.data?.message || 'Vui lòng kiểm tra Backend và thử lại.',
      );
    } finally {
      setRunning(false);
    }
  };

  return (
    <>
      <button
        type="button"
        disabled={running}
        onClick={() => setConfirming(true)}
        title="Nạp lại dữ liệu sản phẩm cho Tư vấn AI"
        className={`inline-flex h-12 items-center gap-2 rounded-lg border border-gray-300 bg-white px-5 text-base font-medium text-gray-900 hover:border-green-600 hover:text-green-700 disabled:cursor-wait disabled:opacity-70 ${className}`}
      >
        {running ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />}
        {running ? `Đang cập nhật AI... ${seconds}s` : 'Cập nhật dữ liệu AI'}
      </button>

      {confirming && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]" onClick={() => setConfirming(false)}>
          <div role="alertdialog" aria-modal="true" aria-labelledby="reindex-title"
            className="relative w-full max-w-[460px] rounded-2xl bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <button type="button" onClick={() => setConfirming(false)} aria-label="Đóng"
              className="absolute right-3 top-3 flex size-9 items-center justify-center rounded-full text-gray-500 hover:bg-gray-100">
              <X size={18} />
            </button>
            <span className="flex size-12 items-center justify-center rounded-full bg-green-50 text-green-600"><Sparkles size={22} /></span>
            <h3 id="reindex-title" className="mt-4 text-lg font-bold text-gray-900">Cập nhật dữ liệu cho Tư vấn AI?</h3>
            <p className="mt-2 text-sm leading-6 text-gray-600">
              Hệ thống sẽ nạp lại <b>toàn bộ sản phẩm đang bán</b> (tên, giá, mô tả, tồn kho) để AI tư vấn đúng thông tin mới nhất.
              Quá trình có thể mất vài chục giây đến vài phút, trong lúc đó bạn vẫn dùng trang quản trị bình thường.
            </p>
            <div className="mt-6 flex gap-3">
              <button ref={cancelRef} type="button" onClick={() => setConfirming(false)}
                className="h-11 flex-1 rounded-lg border border-gray-300 text-sm font-semibold text-gray-700 hover:bg-gray-50">Hủy</button>
              <button type="button" onClick={run}
                className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-green-600 text-sm font-semibold text-white hover:bg-green-700">
                <Sparkles size={16} /> Chạy ngay
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
