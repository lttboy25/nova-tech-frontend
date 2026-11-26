import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, Globe, User, X } from 'lucide-react';
import Button from '../Button';
import ActionBadge from './ActionBadge';
import JsonDiff from './JsonDiff';
import { getLog } from '../../service/auditService';
import { formatTimestamp, ROLE_LABEL, shortId } from '../../utils/audit';
import { parseApiError } from '../../utils/apiError';

function Row({ label, children }) {
  return (
    <div className="grid grid-cols-[110px_1fr] gap-3 border-b border-gray-100 py-3 text-sm sm:grid-cols-[130px_1fr]">
      <dt className="text-gray-500">{label}</dt>
      <dd className="min-w-0 break-words text-gray-900">{children}</dd>
    </div>
  );
}

// Ngăn kéo chi tiết một dòng nhật ký (trượt từ phải sang). Bản ghi được tải lại theo id để lấy đủ trường.
// returnTo: đường dẫn danh sách hiện tại (kèm bộ lọc) – dùng cho liên kết sang trang chi tiết riêng.
export default function AuditLogDrawer({ log, returnTo, onClose, onFilterIp, onFilterUser }) {
  const [detail, setDetail] = useState(null);
  const [gone, setGone] = useState(false);
  const [failed, setFailed] = useState(false);
  const [entered, setEntered] = useState(false);
  const closeRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    setDetail(null);
    setGone(false);
    setFailed(false);
    getLog(log.id)
      .then((d) => !cancelled && setDetail(d))
      .catch((err) => {
        if (cancelled) return;
        const { httpStatus, code } = parseApiError(err);
        if (httpStatus === 404 || code === 2101) setGone(true); // bản ghi đã bị xóa
        else setFailed(true); // lỗi mạng / 5xx: vẫn hiển thị dữ liệu từ dòng đã chọn
      });
    return () => { cancelled = true; };
  }, [log.id]);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setEntered(true));
    closeRef.current?.focus();
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  // Trường nào bản ghi chi tiết có giá trị thì ưu tiên, không thì giữ dữ liệu từ dòng đã chọn
  const defined = Object.fromEntries(Object.entries(detail ?? {}).filter(([, v]) => v !== null && v !== undefined && v !== ''));
  const d = { ...log, ...defined };
  const who = d.userName || d.userEmail || 'Hệ thống';
  const hasDiff = d.before !== null && d.before !== undefined || d.after !== null && d.after !== undefined;

  return (
    <div className="fixed inset-0 z-[90] flex justify-end bg-gray-900/40" onMouseDown={onClose}>
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="audit-title"
        onMouseDown={(e) => e.stopPropagation()}
        className={`flex h-full w-full max-w-[560px] flex-col bg-white shadow-pop transition-transform duration-200 ${entered ? 'translate-x-0' : 'translate-x-full'}`}
      >
        <header className="flex items-start justify-between gap-4 border-b border-gray-200 px-5 py-4 sm:px-6">
          <div>
            <h2 id="audit-title" className="text-lg font-semibold text-gray-900">Chi tiết nhật ký #{shortId(d.id)}</h2>
            <div className="mt-2"><ActionBadge action={d.action} /></div>
          </div>
          <button ref={closeRef} type="button" onClick={onClose} aria-label="Đóng" className="rounded-lg p-1 text-gray-500 hover:bg-gray-100">
            <X size={20} />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-5 py-2 sm:px-6">
          {gone && <p className="my-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-700">Bản ghi này không còn tồn tại trên hệ thống.</p>}
          {failed && (
            <p className="my-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-700">
              Không tải được đầy đủ chi tiết. Đang hiển thị thông tin có sẵn từ danh sách.
            </p>
          )}

          <dl>
            <Row label="Thời gian">{formatTimestamp(d.createdAt) || '—'}</Row>
            <Row label="Người thực hiện">
              <span className="font-medium">{who}</span>
              {d.userName && d.userEmail && <span className="block text-gray-500">{d.userEmail}</span>}
            </Row>
            {d.role && (
              <Row label="Vai trò">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-green-50 px-2.5 py-0.5 text-xs font-medium text-green-700">
                  <span className="size-1.5 rounded-full bg-green-600" />
                  {ROLE_LABEL[String(d.role).replace(/^ROLE_/, '')] ?? d.role}
                </span>
              </Row>
            )}
            <Row label="Địa chỉ IP"><span className="font-mono">{d.ip || '—'}</span></Row>
            {d.userAgent && <Row label="User-Agent"><span className="text-xs text-gray-600">{d.userAgent}</span></Row>}
            <Row label="Đối tượng">{d.entity || '—'}</Row>
            <Row label="Mô tả">{d.description || '—'}</Row>
            {d.endpoint && <Row label="Endpoint"><span className="font-mono text-xs">{d.endpoint}</span></Row>}
          </dl>

          {hasDiff && (
            <section className="mb-4 mt-5">
              <h3 className="mb-2 text-base font-semibold text-gray-900">Dữ liệu thay đổi</h3>
              <JsonDiff before={d.before} after={d.after} />
            </section>
          )}

          <div className="my-4 flex flex-wrap gap-2">
            {d.id && (
              <Button as={Link} to={`/admin/audit-logs/${d.id}`} state={{ from: returnTo }} variant="secondary" size="s" icon={ExternalLink}>
                Mở trang chi tiết
              </Button>
            )}
            {d.userId && (
              <Button variant="secondary" size="s" icon={User} onClick={() => onFilterUser({ id: d.userId, label: who })}>
                Xem log của người này
              </Button>
            )}
            {d.ip && (
              <Button variant="secondary" size="s" icon={Globe} onClick={() => onFilterIp(d.ip)}>
                Xem log từ IP này
              </Button>
            )}
          </div>
        </div>

        <footer className="border-t border-gray-200 p-4">
          <Button variant="secondary" size="l" fullWidth onClick={onClose}>Đóng</Button>
        </footer>
      </aside>
    </div>
  );
}