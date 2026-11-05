import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, Lock, LockOpen, Plus, Search, Trash2, Users } from 'lucide-react';
import Button from '../../components/Button';
import AlertBanner from '../../components/AlertBanner';
import Pagination from '../../components/order/Pagination';
import StatusPill from '../../components/admin/StatusPill';
import UserLockModal from '../../components/admin/UserLockModal';
import UserCreateModal from '../../components/admin/UserCreateModal';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../hooks/useAuth';
import { listAllUsers, listUsers, setUserActive, USER_DELETE_SUPPORTED } from '../../service/userService';
import { canManage, ROLE_INFO, USER_STATUS } from '../../utils/user';
import { formatDateTime, getInitials } from '../../utils/format';
import { parseApiError } from '../../utils/apiError';

const SIZE_OPTIONS = [10, 20, 50];
const field =
  'h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-900 outline-none focus:border-green-600 focus:ring-2 focus:ring-green-500/25';
const iconBtn =
  'flex size-8 items-center justify-center rounded-lg text-gray-500 transition hover:bg-gray-100 hover:text-gray-900 disabled:cursor-not-allowed disabled:text-gray-300 disabled:hover:bg-transparent';
const dateOnly = (v) => (v ? formatDateTime(v).slice(0, 10) : '—');

export default function AdminUsersPage() {
  const toast = useToast();
  const { user: me } = useAuth();
  const [search, setSearch] = useState('');
  const [keyword, setKeyword] = useState('');
  const [role, setRole] = useState('ALL');
  const [status, setStatus] = useState('ALL');
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);

  const [rows, setRows] = useState([]); // server: đúng 1 trang; client (có lọc trạng thái): toàn bộ
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [locking, setLocking] = useState(null);
  const [lockBusy, setLockBusy] = useState(false);
  const [creating, setCreating] = useState(false);

  const clientMode = status !== 'ALL'; // BE chưa có tham số status

  useEffect(() => {
    const t = setTimeout(() => setKeyword(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => { setPage(0); }, [keyword, role, status, size]);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    const filters = { keyword, role: role === 'ALL' ? undefined : role };
    try {
      if (clientMode) {
        setRows(await listAllUsers(filters));
      } else {
        const p = await listUsers({ ...filters, page, size });
        setRows(p.content);
        setTotal(p.totalElements);
        setTotalPages(p.totalPages);
      }
    } catch (err) {
      setLoadError(parseApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, [keyword, role, clientMode, page, size]);

  useEffect(() => { load(); }, [load]);

  const filtered = useMemo(() => (clientMode ? rows.filter((u) => u.status === status) : rows), [rows, clientMode, status]);
  const shownTotal = clientMode ? filtered.length : total;
  const shownPages = clientMode ? Math.max(1, Math.ceil(filtered.length / size)) : totalPages;
  const pageRows = clientMode ? filtered.slice(page * size, (page + 1) * size) : filtered;
  const missingId = rows.some((u) => !u.id);
  const hasFilter = !!(keyword || role !== 'ALL' || status !== 'ALL');

  const clearFilters = () => { setSearch(''); setKeyword(''); setRole('ALL'); setStatus('ALL'); };

  const isSelf = (u) => !!me?.email && u.email.toLowerCase() === me.email.toLowerCase();

  const confirmLock = async () => {
    const u = locking;
    const nextActive = u.status === 'INACTIVE';
    setLockBusy(true);
    try {
      await setUserActive(u.id, nextActive);
      const next = nextActive ? 'ACTIVE' : 'INACTIVE';
      setRows((rs) => rs.map((r) => (r.id === u.id ? { ...r, status: next } : r)));
      toast.success(nextActive ? 'Đã mở khóa tài khoản' : 'Đã khóa tài khoản', u.name);
      setLocking(null);
      if (clientMode) load(); // trạng thái đổi -> dòng có thể rời khỏi bộ lọc
    } catch (err) {
      const { httpStatus, message } = parseApiError(err);
      toast.error(nextActive ? 'Không thể mở khóa' : 'Không thể khóa tài khoản', httpStatus === 404 ? 'Tài khoản không còn tồn tại.' : message);
      setLocking(null);
      if (httpStatus === 404) load();
    } finally {
      setLockBusy(false);
    }
  };

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900 sm:text-[28px] sm:leading-9">Quản lý tài khoản</h1>
          <p className="mt-1 text-sm text-gray-600">Xem, khóa hoặc mở khóa tài khoản người dùng trong hệ thống.</p>
        </div>
        <Button icon={Plus} onClick={() => setCreating(true)}>Thêm tài khoản</Button>
      </div>

      {missingId && (
        <AlertBanner type="warning">
          API <code>GET /users</code> chưa trả <code>userId</code> nên chưa thể xem chi tiết, khóa hay mở khóa.
          Cần thêm <code>userId</code> vào <code>UserProfileResponse</code> ở BE.
        </AlertBanner>
      )}

      <section className="rounded-xl border border-gray-200 bg-white shadow-card">
        <div className="flex flex-wrap items-center gap-3 p-4">
          <div className="relative min-w-[220px] flex-1 sm:max-w-[300px]">
            <Search size={18} strokeWidth={1.5} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm theo tên hoặc email"
              aria-label="Tìm theo tên hoặc email"
              className={`${field} w-full pl-10`}
            />
          </div>
          <select value={role} onChange={(e) => setRole(e.target.value)} aria-label="Lọc theo vai trò" className={field}>
            <option value="ALL">Vai trò: Tất cả</option>
            <option value="CUSTOMER">Vai trò: Customer</option>
            <option value="MANAGER">Vai trò: Manager</option>
          </select>
          <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Lọc theo trạng thái" className={field}>
            <option value="ALL">Trạng thái: Tất cả</option>
            <option value="ACTIVE">Trạng thái: Đang hoạt động</option>
            <option value="INACTIVE">Trạng thái: Đã khóa</option>
          </select>
          {hasFilter && (
            <button type="button" onClick={clearFilters} className="px-1 text-sm font-medium text-green-700 hover:text-green-800">Xóa bộ lọc</button>
          )}
        </div>

        {!loading && !loadError && pageRows.length === 0 ? (
          <div className="flex flex-col items-center px-4 py-16 text-center">
            <span className="flex size-16 items-center justify-center rounded-full bg-green-50 text-green-700"><Users size={28} strokeWidth={1.5} /></span>
            <h2 className="mt-5 text-lg font-semibold text-gray-900">{hasFilter ? 'Không tìm thấy tài khoản' : 'Chưa có tài khoản nào'}</h2>
            {hasFilter && (
              <>
                <p className="mt-1 max-w-sm text-sm text-gray-600">
                  {keyword ? <>Không có tài khoản nào khớp với “{keyword}”. Hãy thử từ khóa khác hoặc xóa bộ lọc.</> : 'Không có tài khoản nào khớp bộ lọc hiện tại.'}
                </p>
                <Button variant="secondary" className="mt-5" onClick={clearFilters}>Xóa bộ lọc</Button>
              </>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Người dùng</th>
                  <th className="px-4 py-3 font-medium">Vai trò</th>
                  <th className="px-4 py-3 font-medium">Số điện thoại</th>
                  <th className="px-4 py-3 font-medium">Trạng thái</th>
                  <th className="px-4 py-3 font-medium">Ngày tạo</th>
                  <th className="px-4 py-3 text-right font-medium">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {loading &&
                  Array.from({ length: 6 }, (_, i) => (
                    <tr key={i}><td colSpan={6} className="px-4 py-4"><div className="h-8 animate-pulse rounded bg-gray-100" /></td></tr>
                  ))}

                {!loading && loadError && (
                  <tr>
                    <td colSpan={6} className="px-4 py-12 text-center text-gray-600">
                      {loadError}{' '}
                      <button type="button" onClick={load} className="font-medium text-green-700 hover:text-green-800">Thử lại</button>
                    </td>
                  </tr>
                )}

                {!loading && !loadError && pageRows.map((u) => {
                  const st = USER_STATUS[u.status] ?? USER_STATUS.ACTIVE;
                  const rl = ROLE_INFO[u.role] ?? ROLE_INFO.CUSTOMER;
                  const locked = u.status === 'INACTIVE';
                  const protectedRow = !canManage(u) || isSelf(u);
                  return (
                    <tr key={u.id ?? u.email} className="transition-colors hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <span className={`flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${locked ? 'bg-gray-100 text-gray-500' : 'bg-green-100 text-green-800'}`}>
                            {getInitials(u.name)}
                          </span>
                          <div className="min-w-0">
                            {u.id ? (
                              <Link to={`/admin/users/${u.id}`} className="block truncate font-medium text-gray-900 hover:text-green-700">{u.name}</Link>
                            ) : (
                              <span className="block truncate font-medium text-gray-900">{u.name}</span>
                            )}
                            <span className="block truncate text-xs text-gray-500">{u.email}</span>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3"><StatusPill tone={rl.tone}>{rl.label}</StatusPill></td>
                      <td className="whitespace-nowrap px-4 py-3 text-gray-700">{u.phone || '—'}</td>
                      <td className="px-4 py-3"><StatusPill tone={st.tone}>{st.label}</StatusPill></td>
                      <td className="whitespace-nowrap px-4 py-3 text-gray-600">{dateOnly(u.createdAt)}</td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1">
                          {u.id ? (
                            <Link to={`/admin/users/${u.id}`} aria-label={`Xem ${u.name}`} title="Xem chi tiết" className={iconBtn}><Eye size={18} strokeWidth={1.5} /></Link>
                          ) : (
                            <span className={iconBtn}><Eye size={18} strokeWidth={1.5} /></span>
                          )}
                          <button
                            type="button"
                            aria-label={`${locked ? 'Mở khóa' : 'Khóa'} ${u.name}`}
                            title={protectedRow ? 'Không thể khóa tài khoản này' : locked ? 'Mở khóa' : 'Khóa tài khoản'}
                            disabled={!u.id || protectedRow}
                            onClick={() => setLocking(u)}
                            className={`${iconBtn} ${locked && !protectedRow ? '!text-green-600 hover:!bg-green-50' : ''}`}
                          >
                            {locked ? <LockOpen size={18} strokeWidth={1.5} /> : <Lock size={18} strokeWidth={1.5} />}
                          </button>
                          <button
                            type="button"
                            aria-label={`Xóa ${u.name}`}
                            title={USER_DELETE_SUPPORTED ? 'Xóa' : 'Chưa hỗ trợ: BE chưa có API xóa tài khoản'}
                            disabled={!USER_DELETE_SUPPORTED || protectedRow}
                            className={`${iconBtn} hover:!bg-red-50 hover:!text-red-600`}
                          >
                            <Trash2 size={18} strokeWidth={1.5} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="border-t border-gray-200 px-4 pb-4">
          <Pagination
            page={page}
            size={size}
            totalElements={shownTotal}
            totalPages={shownPages}
            onChange={setPage}
            unit="kết quả"
            sizeOptions={SIZE_OPTIONS}
            onSizeChange={setSize}
          />
        </div>
      </section>

      <UserLockModal user={locking} loading={lockBusy} onConfirm={confirmLock} onClose={() => setLocking(null)} />
      <UserCreateModal
        open={creating}
        onClose={() => setCreating(false)}
        onCreated={(f) => {
          setCreating(false);
          toast.success('Đã tạo tài khoản', f.fullName);
          load();
        }}
      />
    </div>
  );
}
