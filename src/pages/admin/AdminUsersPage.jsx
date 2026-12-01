import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { Eye, Lock, LockOpen, Plus, Search, Trash2, Users } from 'lucide-react';
import Button from '../../components/Button';
import AlertBanner from '../../components/AlertBanner';
import Pagination from '../../components/order/Pagination';
import StatusPill from '../../components/admin/StatusPill';
import UserLockModal from '../../components/admin/UserLockModal';
import ConfirmModal from '../../components/order/ConfirmModal';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../hooks/useAuth';
import { deleteUser, listAllUsers, listUsers, setUserActive, USER_DELETE_SUPPORTED } from '../../service/userService';
import { canManage, ROLE_INFO, USER_STATUS } from '../../utils/user';
import { formatDateTime, getInitials } from '../../utils/format';
import { parseApiError } from '../../utils/apiError';

const SIZE_OPTIONS = [10, 20, 50];
const ROLES = ['ALL', 'CUSTOMER', 'MANAGER'];
const STATUSES = ['ALL', 'ACTIVE', 'INACTIVE'];
// Giá trị mặc định KHÔNG ghi lên URL cho gọn (URL = /admin/users khi chưa lọc gì)
const DEFAULTS = { q: '', role: 'ALL', status: 'ALL', page: 1, size: 10 };

const field =
  'h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-900 outline-none focus:border-green-600 focus:ring-2 focus:ring-green-500/25';
const iconBtn =
  'flex size-8 items-center justify-center rounded-lg text-gray-500 transition hover:bg-gray-100 hover:text-gray-900 disabled:cursor-not-allowed disabled:text-gray-300 disabled:hover:bg-transparent';
const dateOnly = (v) => (v ? formatDateTime(v).slice(0, 10) : '—');

export default function AdminUsersPage() {
  const toast = useToast();
  const { user: me } = useAuth();
  const location = useLocation();
  const [params, setParams] = useSearchParams();

  // ===== Bộ lọc nằm trên URL: quay lại từ trang chi tiết / F5 / chia sẻ link đều giữ nguyên =====
  const keyword = (params.get('q') ?? '').trim();
  const role = ROLES.includes(params.get('role')) ? params.get('role') : 'ALL';
  const status = STATUSES.includes(params.get('status')) ? params.get('status') : 'ALL';
  const page = Math.max(0, (parseInt(params.get('page'), 10) || 1) - 1); // URL đánh số từ 1, nội bộ từ 0
  const sizeParam = parseInt(params.get('size'), 10);
  const size = SIZE_OPTIONS.includes(sizeParam) ? sizeParam : DEFAULTS.size;

  // Đổi một/nhiều tham số. Mặc định đổi bộ lọc thì về trang 1. Dùng replace để nút Back không phải lùi từng lần gõ/lọc.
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

  // Ô tìm kiếm: gõ ở state cục bộ, sau 300ms mới ghi lên URL
  const [searchText, setSearchText] = useState(keyword);
  const pushed = useRef(keyword); // giá trị q mà chính trang này vừa ghi lên URL
  useEffect(() => {
    const t = setTimeout(() => {
      const v = searchText.trim();
      if (v !== pushed.current) {
        pushed.current = v;
        updateParams({ q: v });
      }
    }, 300);
    return () => clearTimeout(t);
  }, [searchText, updateParams]);
  // URL đổi từ bên ngoài (vd bấm "Xóa bộ lọc") -> cập nhật lại ô nhập
  useEffect(() => {
    if (keyword !== pushed.current) {
      pushed.current = keyword;
      setSearchText(keyword);
    }
  }, [keyword]);

  const [rows, setRows] = useState([]); // server: đúng 1 trang; client (có lọc trạng thái): toàn bộ
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [locking, setLocking] = useState(null);
  const [lockBusy, setLockBusy] = useState(false);
  const [deleting, setDeleting] = useState(null); // tài khoản đang chờ xác nhận xóa
  const [deleteBusy, setDeleteBusy] = useState(false);

  const clientMode = status !== 'ALL'; // BE chưa có tham số status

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

  // URL có page vượt quá số trang thật (vd lọc ít đi) -> kéo về trang cuối thay vì hiện danh sách trống
  useEffect(() => {
    if (!loading && !loadError && page > 0 && page >= shownPages) {
      updateParams({ page: shownPages }, { resetPage: false });
    }
  }, [loading, loadError, page, shownPages, updateParams]);

  const clearFilters = () => {
    pushed.current = '';
    setSearchText('');
    updateParams({ q: '', role: 'ALL', status: 'ALL' });
  };

  // Đường dẫn danh sách hiện tại (kèm bộ lọc) để trang chi tiết biết đường quay lại
  const backState = { from: location.pathname + location.search };

  const isSelf = (u) => !!me?.email && u.email.toLowerCase() === me.email.toLowerCase();

  // Xóa tài khoản: BE chỉ cho xóa khách hàng CHƯA có đơn hàng (đã có đơn -> 409, gợi ý khóa thay vì xóa)
  const confirmDelete = async () => {
    const u = deleting;
    setDeleteBusy(true);
    try {
      await deleteUser(u.id);
      toast.success('Đã xóa tài khoản', u.name);
      setDeleting(null);
      load();
    } catch (err) {
      const { httpStatus, message } = parseApiError(err);
      toast.error('Không thể xóa tài khoản', httpStatus === 404 ? 'Tài khoản không còn tồn tại.' : message);
      setDeleting(null);
      if (httpStatus === 404) load();
    } finally {
      setDeleteBusy(false);
    }
  };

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
        {/* BE giờ chỉ gửi OTP khi tạo tài khoản -> dùng trang riêng có bước nhập OTP */}
        <Button as={Link} to="/admin/users/new" icon={Plus}>Thêm tài khoản</Button>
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
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Tìm theo tên hoặc email"
              aria-label="Tìm theo tên hoặc email"
              className={`${field} w-full pl-10`}
            />
          </div>
          <select value={role} onChange={(e) => updateParams({ role: e.target.value })} aria-label="Lọc theo vai trò" className={field}>
            <option value="ALL">Vai trò: Tất cả</option>
            <option value="CUSTOMER">Vai trò: Customer</option>
            <option value="MANAGER">Vai trò: Manager</option>
          </select>
          <select value={status} onChange={(e) => updateParams({ status: e.target.value })} aria-label="Lọc theo trạng thái" className={field}>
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
                              <Link to={`/admin/users/${u.id}`} state={backState} className="block truncate font-medium text-gray-900 hover:text-green-700">{u.name}</Link>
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
                            <Link to={`/admin/users/${u.id}`} state={backState} aria-label={`Xem ${u.name}`} title="Xem chi tiết" className={iconBtn}><Eye size={18} strokeWidth={1.5} /></Link>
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
                            title={protectedRow ? 'Không thể xóa tài khoản này' : 'Xóa tài khoản (chỉ khi chưa có đơn hàng)'}
                            disabled={!USER_DELETE_SUPPORTED || !u.id || protectedRow}
                            onClick={() => setDeleting(u)}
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
            onChange={(p) => updateParams({ page: p + 1 }, { resetPage: false })}
            unit="kết quả"
            sizeOptions={SIZE_OPTIONS}
            onSizeChange={(s) => updateParams({ size: s })}
          />
        </div>
      </section>

      <UserLockModal user={locking} loading={lockBusy} onConfirm={confirmLock} onClose={() => setLocking(null)} />
      <ConfirmModal
        open={Boolean(deleting)}
        title="Xóa tài khoản?"
        confirmLabel="Xóa tài khoản"
        danger
        loading={deleteBusy}
        onConfirm={confirmDelete}
        onClose={() => setDeleting(null)}
      >
        Tài khoản <b>{deleting?.name}</b> ({deleting?.email}) sẽ bị xóa vĩnh viễn cùng giỏ hàng. Thao tác này không thể hoàn tác.
        <span className="mt-2 block text-gray-500">Chỉ xóa được tài khoản chưa có đơn hàng nào. Tài khoản đã mua hàng hãy dùng chức năng Khóa.</span>
      </ConfirmModal>
    </div>
  );
}