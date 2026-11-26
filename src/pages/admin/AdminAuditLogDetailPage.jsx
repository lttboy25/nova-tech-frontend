import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Globe, User } from 'lucide-react';
import Button from '../../components/Button';
import ActionBadge from '../../components/admin/ActionBadge';
import JsonDiff from '../../components/admin/JsonDiff';
import { getLog } from '../../service/auditService';
import { formatTimestamp, ROLE_LABEL, shortId } from '../../utils/audit';
import { parseApiError } from '../../utils/apiError';

function Row({ label, children }) {
  return (
    <div className="grid grid-cols-[110px_1fr] gap-3 border-b border-gray-100 py-3 text-sm sm:grid-cols-[160px_1fr]">
      <dt className="text-gray-500">{label}</dt>
      <dd className="min-w-0 break-words text-gray-900">{children}</dd>
    </div>
  );
}

// Trang chi tiết một dòng nhật ký (liên kết trực tiếp được, khác với ngăn kéo trong trang danh sách).
// Danh sách truyền đường dẫn kèm bộ lọc qua location.state.from; mở thẳng link thì quay về danh sách mặc định.
export default function AdminAuditLogDetailPage() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const backTo = location.state?.from || '/admin/audit-logs';

  const [log, setLog] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null); // { notFound, message }

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setLog(await getLog(id));
    } catch (err) {
      const { httpStatus, code, message } = parseApiError(err);
      // 404 / mã 2101: không có bản ghi; 400 / mã 1900: id sai định dạng
      setError({ notFound: httpStatus === 404 || httpStatus === 400 || code === 2101 || code === 1900, message });
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  // ESC quay lại danh sách (giữ bộ lọc), giống ngăn kéo
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && navigate(backTo);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [navigate, backTo]);

  const header = (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-2xl font-semibold text-gray-900 sm:text-[28px] sm:leading-9">
        Chi tiết nhật ký{log ? ` #${shortId(log.id)}` : ''}
      </h1>
      <Button as={Link} to={backTo} variant="secondary" icon={ArrowLeft}>Quay lại danh sách</Button>
    </div>
  );

  if (loading) {
    return (
      <div>
        {header}
        <div className="h-96 animate-pulse rounded-xl bg-gray-100" />
      </div>
    );
  }

  if (error || !log) {
    return (
      <div>
        {header}
        <div className="rounded-xl border border-gray-200 bg-white px-4 py-16 text-center shadow-card">
          <p className="text-lg font-semibold text-gray-900">{error?.notFound ? 'Không tìm thấy nhật ký' : 'Không tải được nhật ký'}</p>
          <p className="mt-1 text-sm text-gray-600">
            {error?.notFound ? 'Bản ghi không tồn tại hoặc đã bị xóa.' : error?.message}
          </p>
          <div className="mt-5 flex justify-center gap-2">
            {!error?.notFound && <Button variant="secondary" onClick={load}>Thử lại</Button>}
            <Button onClick={() => navigate(backTo)}>Về danh sách</Button>
          </div>
        </div>
      </div>
    );
  }

  const who = log.userName || log.userEmail || 'Hệ thống';
  const hasDiff = (log.before !== null && log.before !== undefined) || (log.after !== null && log.after !== undefined);

  return (
    <div>
      {header}

      <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-card sm:p-6">
        <div className="mb-2 flex flex-wrap items-center gap-3">
          <ActionBadge action={log.action} />
          <span className="text-sm text-gray-500">{formatTimestamp(log.createdAt)}</span>
        </div>

        <dl>
          <Row label="Thời gian">{formatTimestamp(log.createdAt) || '—'}</Row>
          <Row label="Người thực hiện">
            <span className="font-medium">{who}</span>
            {log.userName && log.userEmail && <span className="block text-gray-500">{log.userEmail}</span>}
          </Row>
          {log.role && (
            <Row label="Vai trò">{ROLE_LABEL[String(log.role).replace(/^ROLE_/, '')] ?? log.role}</Row>
          )}
          <Row label="Hành động">{log.action || '—'}</Row>
          <Row label="Địa chỉ IP"><span className="font-mono">{log.ip || '—'}</span></Row>
          {log.userAgent && <Row label="User-Agent"><span className="text-xs text-gray-600">{log.userAgent}</span></Row>}
          <Row label="Đối tượng">{log.entity || '—'}</Row>
          <Row label="Mô tả">{log.description || '—'}</Row>
          {log.endpoint && <Row label="Endpoint"><span className="font-mono text-xs">{log.endpoint}</span></Row>}
          <Row label="Mã nhật ký"><span className="font-mono text-xs">{log.id}</span></Row>
        </dl>

        {hasDiff && (
          <section className="mt-5">
            <h2 className="mb-2 text-base font-semibold text-gray-900">Dữ liệu thay đổi</h2>
            <JsonDiff before={log.before} after={log.after} />
          </section>
        )}

        {(log.userId || log.ip) && (
          <div className="mt-5 flex flex-wrap gap-2">
            {log.userId && (
              <Button
                as={Link}
                to={`/admin/audit-logs?${new URLSearchParams({ user: log.userId, ulabel: who })}`}
                variant="secondary"
                size="s"
                icon={User}
              >
                Xem log của người này
              </Button>
            )}
            {log.ip && (
              <Button as={Link} to={`/admin/audit-logs?${new URLSearchParams({ ip: log.ip })}`} variant="secondary" size="s" icon={Globe}>
                Xem log từ IP này
              </Button>
            )}
          </div>
        )}
      </section>
    </div>
  );
}