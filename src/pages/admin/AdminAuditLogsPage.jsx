import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { Calendar, Download, Eye, Globe, Search, X } from 'lucide-react';
import Button from '../../components/Button';
import Pagination from '../../components/order/Pagination';
import ActionBadge from '../../components/admin/ActionBadge';
import AuditLogDrawer from '../../components/admin/AuditLogDrawer';
import { useToast } from '../../context/ToastContext';
import { fetchAllLogs, fetchLogs } from '../../service/auditService';
import { AUDIT_ACTIONS, downloadCsv, formatTimestamp, isValidIp, toDateKey } from '../../utils/audit';
import { parseApiError } from '../../utils/apiError';

const SIZE_OPTIONS = [10, 20, 50];
const ACTIONS = ['ALL', ...AUDIT_ACTIONS];
const SEARCH_CAP = 1000; // tìm theo từ khóa / lọc IP: tối đa 1.000 bản ghi mới nhất
const EXPORT_CAP = 2000;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
// Giá trị mặc định KHÔNG ghi lên URL cho gọn
const DEFAULTS = { q: '', ip: '', from: '', to: '', action: 'ALL', user: '', ulabel: '', page: 1, size: 20 };

const field =
  'rounded-lg border border-gray-300 bg-white text-base text-gray-900 outline-none focus-within:border-green-600 focus-within:ring-2 focus-within:ring-green-500/25 sm:text-sm';

const displayName = (l) => l.userName || l.userEmail || 'Hệ thống';
const toKeyword = (t) => t.trim();
const toIpParam = (t) => (isValidIp(t.trim()) ? t.trim() : ''); // IP không hợp lệ -> không lọc (và báo lỗi ở ô nhập)

// Ô nhập gõ ở state cục bộ, sau `ms` mới ghi lên URL. URL đổi từ bên ngoài (Xóa bộ lọc, nút trong ngăn kéo...) thì ô nhập tự cập nhật theo.
function useUrlField(urlValue, ms, toUrl, push) {
  const [text, setText] = useState(urlValue);
  const pushed = useRef(urlValue);
  useEffect(() => {
    const t = setTimeout(() => {
      const v = toUrl(text);
      if (v !== pushed.current) {
        pushed.current = v;
        push(v);
      }
    }, ms);
    return () => clearTimeout(t);
  }, [text, ms, toUrl, push]);
  useEffect(() => {
    if (urlValue !== pushed.current) {
      pushed.current = urlValue;
      setText(urlValue);
    }
  }, [urlValue]);
  const clear = useCallback(() => {
    pushed.current = '';
    setText('');
  }, []);
  return [text, setText, clear];
}

export default function AdminAuditLogsPage() {
  const toast = useToast();
  const location = useLocation();
  const [params, setParams] = useSearchParams();

  // ===== Bộ lọc nằm trên URL: quay lại từ trang chi tiết / F5 / chia sẻ link đều giữ nguyên =====
  const qUrl = params.get('q') ?? '';
  const ipUrl = params.get('ip') ?? '';
  const dateFrom = DATE_RE.test(params.get('from') ?? '') ? params.get('from') : '';
  const dateTo = DATE_RE.test(params.get('to') ?? '') ? params.get('to') : '';
  const action = ACTIONS.includes(params.get('action')) ? params.get('action') : 'ALL';
  const userId = params.get('user') ?? '';
  const userFilter = userId ? { id: userId, label: params.get('ulabel') || userId } : null; // lọc theo userId ở BE
  const page = Math.max(0, (parseInt(params.get('page'), 10) || 1) - 1); // URL đánh số từ 1, nội bộ từ 0
  const sizeParam = parseInt(params.get('size'), 10);
  const size = SIZE_OPTIONS.includes(sizeParam) ? sizeParam : DEFAULTS.size;

  const updateParams = useCallback(
    (patch, { resetPage = true } = {}) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          Object.entries(patch).forEach(([k, v]) => {
            if (v === undefined || v === null || v === '' || v === DEFAULTS[k]) next.delete(k);
            else next.set(k, String(v));
          });
          if (resetPage && !('page' in patch)) next.delete('page');
          return next;
        },
        { replace: true }
      );
    },
    [setParams]
  );

  const pushKeyword = useCallback((v) => updateParams({ q: v }), [updateParams]);
  const pushIp = useCallback((v) => updateParams({ ip: v }), [updateParams]);
  const [keyword, setKeyword, clearKeyword] = useUrlField(qUrl, 300, toKeyword, pushKeyword);
  const [ipInput, setIpInput, clearIpInput] = useUrlField(ipUrl, 400, toIpParam, pushIp);

  const q = qUrl.trim().toLowerCase();
  const ipInvalid = !!ipInput.trim() && !isValidIp(ipInput.trim());
  const ipQ = ipUrl && isValidIp(ipUrl) ? ipUrl : '';
  const rangeInvalid = !!dateFrom && !!dateTo && dateFrom > dateTo;
  const effFrom = rangeInvalid ? '' : dateFrom;
  const effTo = rangeInvalid ? '' : dateTo;

  // ---- dữ liệu ----
  // serverMode: phân trang ở BE (nhanh). Có từ khóa hoặc IP: BE không hỗ trợ -> lấy tối đa 1.000 bản ghi rồi lọc/phân trang ở FE.
  const serverMode = !q && !ipQ;
  const [serverPage, setServerPage] = useState({ content: [], totalElements: 0 });
  const [source, setSource] = useState([]);
  const [truncated, setTruncated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [exporting, setExporting] = useState(false);

  const serverParams = useMemo(
    () => ({
      userId: userFilter?.id,
      action: action === 'ALL' ? undefined : action,
      from: effFrom ? `${effFrom}T00:00:00` : undefined,
      to: effTo ? `${effTo}T23:59:59` : undefined,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [userId, action, effFrom, effTo]
  );

  // Áp lại toàn bộ bộ lọc ở FE: bắt buộc khi nguồn là endpoint theo IP (endpoint đó không nhận bộ lọc khác),
  // còn với nguồn đã lọc ở BE thì chỉ là lọc lặp, không đổi kết quả.
  const matches = useCallback(
    (l) => {
      if (action !== 'ALL' && l.action !== action) return false;
      if (userId && l.userId !== userId) return false;
      const day = toDateKey(l.createdAt);
      if (effFrom && day < effFrom) return false;
      if (effTo && day > effTo) return false;
      if (q) {
        const hay = [l.userName, l.userEmail, l.entity, l.description, l.ip].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    },
    [action, userId, effFrom, effTo, q]
  );

  const fetchKey = JSON.stringify([serverMode, serverParams, ipQ, serverMode ? [page, size] : 0]);

  const load = useCallback(() => {
    // Khoảng ngày sai (từ > đến): báo lỗi ở ô nhập và KHÔNG gọi API; giữ nguyên kết quả đang hiển thị
    if (rangeInvalid) {
      setLoading(false);
      return undefined;
    }
    let cancelled = false;
    setLoading(true);
    setError('');
    const run = serverMode
      ? fetchLogs({ ...serverParams, page, size }).then((p) => !cancelled && (setServerPage(p), setTruncated(false)))
      : fetchAllLogs({ ip: ipQ || undefined, ...serverParams }, SEARCH_CAP).then(
          (r) => !cancelled && (setSource(r.items), setTruncated(r.truncated))
        );
    run
      .catch((err) => !cancelled && setError(parseApiError(err).message))
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fetchKey, rangeInvalid]);

  useEffect(() => load(), [load]);

  const filteredClient = useMemo(() => (serverMode ? [] : source.filter(matches)), [serverMode, source, matches]);
  const total = serverMode ? serverPage.totalElements : filteredClient.length;
  const totalPages = Math.max(1, Math.ceil(total / size));
  const rows = serverMode ? serverPage.content : filteredClient.slice(page * size, (page + 1) * size);

  // URL có page vượt quá số trang thật -> kéo về trang cuối
  useEffect(() => {
    if (!loading && !error && page > 0 && page >= totalPages) updateParams({ page: totalPages }, { resetPage: false });
  }, [loading, error, page, totalPages, updateParams]);

  const hasFilter = !!(keyword || ipInput || dateFrom || dateTo || action !== 'ALL' || userFilter);
  const clearAll = () => {
    clearKeyword();
    clearIpInput();
    updateParams({ q: '', ip: '', from: '', to: '', action: 'ALL', user: '', ulabel: '' });
  };

  const closeDrawer = useCallback(() => setSelected(null), []);
  // Đường dẫn danh sách hiện tại (kèm bộ lọc) để trang chi tiết riêng biết đường quay lại
  const returnTo = location.pathname + location.search;

  const handleExport = async () => {
    setExporting(true);
    try {
      const { items, truncated: cut } = await fetchAllLogs({ ip: ipQ || undefined, ...serverParams }, EXPORT_CAP);
      const data = items.filter(matches);
      if (data.length === 0) {
        toast.error('Không có dữ liệu để xuất', 'Hãy đổi bộ lọc rồi thử lại.');
        return;
      }
      const d = new Date();
      const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
      downloadCsv(
        `nhat-ky-he-thong-${stamp}.csv`,
        ['Thời gian', 'Người dùng', 'Email', 'Hành động', 'Đối tượng', 'Mô tả', 'IP'],
        data.map((l) => [formatTimestamp(l.createdAt), displayName(l), l.userEmail, l.action, l.entity, l.description, l.ip])
      );
      toast.success('Đã xuất CSV', `${data.length} bản ghi${cut ? ` (chỉ ${EXPORT_CAP} bản ghi mới nhất)` : ''}`);
    } catch (err) {
      toast.error('Không thể xuất CSV', parseApiError(err).message);
    } finally {
      setExporting(false);
    }
  };

  const chip = (active) =>
    `rounded-full border px-3 py-1 text-xs font-medium transition ${
      active ? 'border-green-600 bg-green-50 text-green-700' : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
    }`;

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-gray-900 sm:text-[28px] sm:leading-9">Nhật ký hệ thống</h1>
        <p className="mt-1 text-sm text-gray-600">Theo dõi mọi thao tác của người dùng và quản trị viên.</p>
      </div>

      <section className="rounded-xl border border-gray-200 bg-white shadow-card">
        <div className="space-y-3 p-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className={`relative min-w-[200px] flex-1 sm:max-w-[260px] ${field}`}>
              <Search size={18} strokeWidth={1.5} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="search"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Tìm theo người dùng"
                aria-label="Tìm theo người dùng"
                className="h-10 w-full bg-transparent pl-10 pr-3 outline-none"
              />
            </div>

            <div className={`flex h-10 items-center gap-2 px-3 ${field} ${rangeInvalid ? '!border-red-600' : ''}`}>
              <Calendar size={18} strokeWidth={1.5} className="shrink-0 text-gray-400" />
              <input type="date" value={dateFrom} max={dateTo || undefined} onChange={(e) => updateParams({ from: e.target.value })} aria-label="Từ ngày" className="w-[128px] bg-transparent text-sm outline-none" />
              <span className="text-gray-400">–</span>
              <input type="date" value={dateTo} min={dateFrom || undefined} onChange={(e) => updateParams({ to: e.target.value })} aria-label="Đến ngày" className="w-[128px] bg-transparent text-sm outline-none" />
              {(dateFrom || dateTo) && (
                <button type="button" aria-label="Xóa khoảng ngày" onClick={() => updateParams({ from: '', to: '' })} className="text-gray-400 hover:text-gray-700">
                  <X size={16} />
                </button>
              )}
            </div>

            <div className={`flex h-10 w-[190px] items-center gap-2 px-3 ${field} ${ipInvalid ? '!border-red-600' : ''}`}>
              <Globe size={16} strokeWidth={1.5} className="shrink-0 text-gray-400" />
              <input
                value={ipInput}
                onChange={(e) => setIpInput(e.target.value)}
                placeholder="Lọc theo IP"
                aria-label="Lọc theo IP"
                className="min-w-0 flex-1 bg-transparent font-mono outline-none placeholder:font-sans"
              />
              <span className="rounded-full bg-green-50 px-2 py-0.5 text-[10px] font-medium text-green-700">Beta</span>
            </div>

            <Button variant="secondary" icon={Download} loading={exporting} onClick={handleExport} className="sm:ml-auto">
              Xuất CSV
            </Button>
          </div>

          {(rangeInvalid || ipInvalid) && (
            <p role="alert" className="text-xs text-red-600">
              {rangeInvalid ? '“Từ ngày” phải trước hoặc bằng “Đến ngày”. ' : ''}
              {ipInvalid ? 'Địa chỉ IP không hợp lệ.' : ''}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-sm text-gray-600">Hành động:</span>
            {ACTIONS.map((a) => (
              <button key={a} type="button" onClick={() => updateParams({ action: a })} aria-pressed={action === a} className={chip(action === a)}>
                {a === 'ALL' ? 'Tất cả' : a}
              </button>
            ))}
            {userFilter && (
              <span className="ml-1 inline-flex items-center gap-1 rounded-full bg-green-50 py-1 pl-3 pr-1.5 text-xs font-medium text-green-700">
                Người dùng: {userFilter.label}
                <button type="button" aria-label="Bỏ lọc người dùng" onClick={() => updateParams({ user: '', ulabel: '' })} className="rounded-full p-0.5 hover:bg-green-100">
                  <X size={14} />
                </button>
              </span>
            )}
            {hasFilter && (
              <button type="button" onClick={clearAll} className="ml-auto text-sm font-medium text-green-700 hover:text-green-800">
                Xóa bộ lọc
              </button>
            )}
          </div>

          {!serverMode && truncated && (
            <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700">
              Đang tìm trong {SEARCH_CAP.toLocaleString('vi-VN')} bản ghi mới nhất. Thu hẹp khoảng ngày để kết quả đầy đủ hơn.
            </p>
          )}
        </div>

        <div className="overflow-x-auto border-t border-gray-200">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
              <tr>
                <th className="px-4 py-3 font-medium">Thời gian</th>
                <th className="px-4 py-3 font-medium">Người dùng</th>
                <th className="px-4 py-3 font-medium">Action</th>
                <th className="px-4 py-3 font-medium">Đối tượng</th>
                <th className="px-4 py-3 font-medium">Mô tả</th>
                <th className="px-4 py-3 font-medium">IP</th>
                <th className="w-10 px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {loading &&
                Array.from({ length: 6 }, (_, i) => (
                  <tr key={i}><td colSpan={7} className="px-4 py-4"><div className="h-6 animate-pulse rounded bg-gray-100" /></td></tr>
                ))}

              {!loading && error && (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-gray-600">
                    {error}{' '}
                    <button type="button" onClick={load} className="font-medium text-green-700 hover:text-green-800">Thử lại</button>
                  </td>
                </tr>
              )}

              {!loading && !error && rows.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-gray-600">
                    {hasFilter ? 'Không có nhật ký phù hợp với bộ lọc.' : 'Chưa có nhật ký nào.'}{' '}
                    {hasFilter && <button type="button" onClick={clearAll} className="font-medium text-green-700 hover:text-green-800">Xóa bộ lọc</button>}
                  </td>
                </tr>
              )}

              {!loading && !error &&
                rows.map((l) => (
                  <tr
                    key={l.id}
                    tabIndex={0}
                    onClick={() => setSelected(l)}
                    onKeyDown={(e) => e.key === 'Enter' && setSelected(l)}
                    className="cursor-pointer hover:bg-gray-50 focus-visible:bg-gray-50"
                  >
                    <td className="whitespace-nowrap px-4 py-3 text-gray-600">{formatTimestamp(l.createdAt)}</td>
                    <td className="px-4 py-3 font-medium text-gray-900">{displayName(l)}</td>
                    <td className="px-4 py-3"><ActionBadge action={l.action} /></td>
                    <td className="px-4 py-3 text-gray-900">{l.entity || '—'}</td>
                    <td className="max-w-[260px] px-4 py-3 text-gray-600">
                      <span className="block truncate" title={l.description}>{l.description || '—'}</span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-gray-600">{l.ip || '—'}</td>
                    <td className="px-4 py-3">
                      <button type="button" aria-label="Xem chi tiết" title="Xem chi tiết" onClick={(e) => { e.stopPropagation(); setSelected(l); }} className="flex size-8 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-900">
                        <Eye size={18} strokeWidth={1.5} />
                      </button>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>

        <div className="border-t border-gray-200 px-4 pb-4">
          <Pagination
            page={page}
            size={size}
            totalElements={error ? 0 : total}
            totalPages={totalPages}
            onChange={(p) => updateParams({ page: p + 1 }, { resetPage: false })}
            unit="kết quả"
            sizeOptions={SIZE_OPTIONS}
            onSizeChange={(s) => updateParams({ size: s })}
          />
        </div>
      </section>

      {selected && (
        <AuditLogDrawer
          log={selected}
          returnTo={returnTo}
          onClose={closeDrawer}
          onFilterIp={(ip) => { setSelected(null); updateParams({ ip }); }}
          onFilterUser={(u) => { setSelected(null); updateParams({ user: u.id, ulabel: u.label }); }}
        />
      )}
    </div>
  );
}