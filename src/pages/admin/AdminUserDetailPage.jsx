import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft, Calendar, CircleAlert, History, KeyRound, Lock, LockOpen, LogIn, LogOut, MapPin,
  Phone, ShoppingBag, UserPlus, UserRound, Eye, Globe, Trash2,
} from 'lucide-react';
import Button from '../../components/Button';
import AlertBanner from '../../components/AlertBanner';
import StatusPill from '../../components/admin/StatusPill';
import StatusBadge from '../../components/order/StatusBadge';
import UserLockModal from '../../components/admin/UserLockModal';
import ConfirmModal from '../../components/order/ConfirmModal';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../hooks/useAuth';
import { deleteUser, getUser, getUserOrders, setUserActive, USER_DELETE_SUPPORTED } from '../../service/userService';
import { fetchLogs } from '../../service/auditService';
import { canManage, describeLog, ROLE_INFO, USER_STATUS } from '../../utils/user';
import { formatCurrency, formatDateTime, getInitials } from '../../utils/format';
import { formatTimestamp } from '../../utils/audit';
import { formatDate } from '../../utils/order';
import { parseApiError } from '../../utils/apiError';

const LOG_ICONS = { login: LogIn, logout: LogOut, order: ShoppingBag, password: KeyRound, register: UserPlus, profile: UserRound };
const auditLink = (id, label) => `/admin/audit-logs?userId=${encodeURIComponent(id)}&label=${encodeURIComponent(label || '')}`;

function InfoRow({ icon: Icon, label, children }) {
  return (
    <div className="flex gap-3 border-t border-gray-200 py-3.5">
      <Icon size={18} strokeWidth={1.5} className="mt-0.5 shrink-0 text-gray-400" />
      <div className="min-w-0">
        <p className="text-xs text-gray-500">{label}</p>
        <p className="mt-0.5 break-words text-sm font-medium text-gray-900">{children || '—'}</p>
      </div>
    </div>
  );
}

function ActivityList({ logs, loading, error }) {
  if (loading) return <div className="space-y-3">{[0, 1, 2].map((i) => <div key={i} className="h-9 animate-pulse rounded bg-gray-100" />)}</div>;
  if (error) return <p className="text-sm text-gray-600">{error}</p>;
  if (!logs.length) return <p className="text-sm text-gray-600">Chưa có hoạt động nào được ghi nhận.</p>;
  return (
    <ul>
      {logs.map((l, i) => {
        const { title, icon } = describeLog(l);
        const Icon = LOG_ICONS[icon];
        return (
          <li key={l.id ?? i} className="relative flex items-start gap-4 pb-5 last:pb-0">
            {i < logs.length - 1 && <span className="absolute left-[17px] top-9 h-[calc(100%-28px)] w-px bg-gray-200" />}
            <span className="relative z-[1] flex size-9 shrink-0 items-center justify-center rounded-full bg-green-50 text-green-700">
              <Icon size={16} strokeWidth={1.5} />
            </span>
            <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-4 pt-1.5">
              {l.id ? (
            <Link to={`/admin/audit-logs/${l.id}`} className="text-sm font-medium text-gray-900 hover:text-green-700">{title}</Link>
          ) : (
            <span className="text-sm font-medium text-gray-900">{title}</span>
          )}
              <span className="text-xs text-gray-500">{formatTimestamp(l.createdAt).slice(0, 16)}{l.ip && ` · IP ${l.ip}`}</span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export default function AdminUserDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const backTo = location.state?.from || '/admin/users';
  const toast = useToast();
  const { user: me } = useAuth();

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null); // { message, notFound }
  const [tab, setTab] = useState('orders');

  const [orders, setOrders] = useState({ content: [], totalElements: 0 });
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [logs, setLogs] = useState([]);
  const [lastLogin, setLastLogin] = useState(null);
  const [logsLoading, setLogsLoading] = useState(true);
  const [logsError, setLogsError] = useState('');

  const [lockOpen, setLockOpen] = useState(false);
  const [lockBusy, setLockBusy] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setUser(await getUser(id));
    } catch (err) {
      const { httpStatus, code, message } = parseApiError(err);
      setError({ message, notFound: httpStatus === 404 || httpStatus === 400 || code === 1102 || code === 1900 });
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  // Đơn hàng + nhật ký tải độc lập: một phần lỗi không làm hỏng cả trang
  useEffect(() => {
    let alive = true;
    setOrdersLoading(true);
    getUserOrders(id, { size: 10 })
      .then((o) => alive && setOrders(o))
      .catch(() => alive && setOrders({ content: [], totalElements: 0 }))
      .finally(() => alive && setOrdersLoading(false));

    setLogsLoading(true);
    setLogsError('');
    Promise.all([fetchLogs({ userId: id, size: 6 }), fetchLogs({ userId: id, action: 'LOGIN', size: 1 })])
      .then(([recent, login]) => {
        if (!alive) return;
        setLogs(recent.content);
        setLastLogin(login.content[0] ?? null);
      })
      .catch((err) => alive && setLogsError(parseApiError(err).message))
      .finally(() => alive && setLogsLoading(false));
    return () => { alive = false; };
  }, [id]);

  const confirmDelete = async () => {
    setDeleteBusy(true);
    try {
      await deleteUser(user.id ?? id);
      toast.success('Đã xóa tài khoản', user.name);
      setDeleteOpen(false);
      navigate(backTo, { replace: true });
    } catch (err) {
      toast.error('Không thể xóa tài khoản', parseApiError(err).message);
      setDeleteOpen(false);
    } finally {
      setDeleteBusy(false);
    }
  };

  const confirmLock = async () => {
    const nextActive = user.status === 'INACTIVE';
    setLockBusy(true);
    try {
      await setUserActive(user.id ?? id, nextActive);
      setUser((u) => ({ ...u, status: nextActive ? 'ACTIVE' : 'INACTIVE' }));
      toast.success(nextActive ? 'Đã mở khóa tài khoản' : 'Đã khóa tài khoản', user.name);
      setLockOpen(false);
    } catch (err) {
      toast.error(nextActive ? 'Không thể mở khóa' : 'Không thể khóa tài khoản', parseApiError(err).message);
      setLockOpen(false);
    } finally {
      setLockBusy(false);
    }
  };

  const header = (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-2xl font-semibold text-gray-900 sm:text-[28px] sm:leading-9">Chi tiết tài khoản</h1>
      <Button as={Link} to={backTo} variant="secondary" icon={ArrowLeft}>Quay lại danh sách</Button>
    </div>
  );

  if (loading) {
    return (
      <div role="status" aria-busy="true">
        <span className="sr-only">Đang tải thông tin tài khoản…</span>
        {header}
        <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
          <div className="h-96 animate-pulse rounded-xl bg-gray-100" />
          <div className="h-96 animate-pulse rounded-xl bg-gray-100" />
        </div>
      </div>
    );
  }

  if (error || !user) {
    return (
      <div>
        {header}
        <div className="rounded-xl border border-gray-200 bg-white px-4 py-16 text-center shadow-card">
          <p className="text-lg font-semibold text-gray-900">{error?.notFound ? 'Không tìm thấy tài khoản' : 'Không thể tải tài khoản'}</p>
          <p className="mt-1 text-sm text-gray-600">{error?.notFound ? 'Tài khoản không tồn tại hoặc đã bị xóa.' : error?.message}</p>
          <div className="mt-5 flex justify-center gap-2">
            {!error?.notFound && <Button variant="secondary" onClick={load}>Thử lại</Button>}
            <Button onClick={() => navigate(backTo)}>Về danh sách</Button>
          </div>
        </div>
      </div>
    );
  }

  const locked = user.status === 'INACTIVE';
  const st = USER_STATUS[user.status] ?? USER_STATUS.ACTIVE;
  const rl = ROLE_INFO[user.role] ?? ROLE_INFO.CUSTOMER;
  const isSelf = !!me?.email && me.email.toLowerCase() === user.email.toLowerCase();
  const lockable = canManage(user) && !isSelf;
  // Xóa: cùng điều kiện như khóa + chưa có đơn hàng nào (BE kiểm tra lại)
  const deletable = USER_DELETE_SUPPORTED && lockable;
  const hasOrders = orders.totalElements > 0;
  const ip = lastLogin?.ip || logs[0]?.ip;

  const tabBtn = (key, label) => (
    <button
      type="button"
      role="tab"
      aria-selected={tab === key}
      onClick={() => setTab(key)}
      className={`-mb-px border-b-2 px-4 py-3 text-sm font-medium transition ${tab === key ? 'border-green-600 text-green-700' : 'border-transparent text-gray-600 hover:text-gray-900'}`}
    >
      {label}
    </button>
  );

  return (
    <div>
      {header}

      {locked && (
        <div role="alert" className="mb-6 flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm">
          <CircleAlert size={20} strokeWidth={1.5} className="mt-0.5 shrink-0 text-red-600" />
          <div>
            <p className="font-semibold text-gray-900">Tài khoản đang bị khóa</p>
            <p className="text-gray-600">
              {user.lockedBy ? `Khóa bởi ${user.lockedBy}${user.lockedAt ? ` lúc ${formatDateTime(user.lockedAt)}` : ''}. ` : ''}
              {user.lockReason ? `Lý do: ${user.lockReason}.` : 'Người dùng không thể đăng nhập cho đến khi được mở khóa.'}
            </p>
          </div>
        </div>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[360px_1fr]">
        <aside className="rounded-xl border border-gray-200 bg-white p-6 shadow-card">
          <div className="flex flex-col items-center text-center">
            <span className={`flex size-[72px] items-center justify-center rounded-full text-2xl font-semibold ${locked ? 'bg-gray-100 text-gray-500' : 'bg-green-100 text-green-800'}`}>
              {getInitials(user.name)}
            </span>
            <h2 className="mt-4 text-lg font-semibold text-gray-900">{user.name}</h2>
            <p className="text-sm text-gray-500">{user.email}</p>
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              <StatusPill tone={rl.tone}>{rl.label}</StatusPill>
              <StatusPill tone={st.tone}>{st.label}</StatusPill>
            </div>
          </div>

          {lockable && (
            <Button
              fullWidth
              icon={locked ? LockOpen : Lock}
              onClick={() => setLockOpen(true)}
              className={`mt-5 ${locked ? '' : '!bg-red-600 hover:!bg-red-700'}`}
            >
              {locked ? 'Mở khóa' : 'Khóa tài khoản'}
            </Button>
          )}

          {deletable && (
            <>
              <Button
                fullWidth
                variant="danger"
                icon={Trash2}
                disabled={ordersLoading || hasOrders}
                onClick={() => setDeleteOpen(true)}
                className="mt-3"
              >
                Xóa tài khoản
              </Button>
              {hasOrders && (
                <p className="mt-2 text-center text-xs text-gray-500">
                  Tài khoản đã có {orders.totalElements} đơn hàng nên không thể xóa. Hãy khóa tài khoản nếu cần.
                </p>
              )}
            </>
          )}

          <div className="mt-5">
            <InfoRow icon={Phone} label="Số điện thoại">{user.phone}</InfoRow>
            <InfoRow icon={MapPin} label="Địa chỉ">{user.address}</InfoRow>
            <InfoRow icon={Calendar} label="Ngày tạo">{formatDateTime(user.createdAt)}</InfoRow>
            <InfoRow icon={History} label="Đăng nhập gần nhất">{lastLogin ? formatTimestamp(lastLogin.createdAt).slice(0, 16) : ''}</InfoRow>
            <InfoRow icon={Globe} label="Địa chỉ IP">{ip}</InfoRow>
          </div>
        </aside>

        <div className="min-w-0 space-y-6">
          <section className="rounded-xl border border-gray-200 bg-white shadow-card">
            <div role="tablist" className="flex gap-1 border-b border-gray-200 px-2">
              {tabBtn('info', 'Thông tin')}
              {tabBtn('orders', `Đơn hàng (${orders.totalElements})`)}
              {tabBtn('activity', 'Nhật ký hoạt động')}
            </div>

            {tab === 'info' && (
              <dl className="grid gap-x-8 gap-y-4 p-6 text-sm sm:grid-cols-2">
                {[
                  ['Họ và tên', user.name],
                  ['Email', user.email],
                  ['Số điện thoại', user.phone],
                  ['Vai trò', rl.label],
                  ['Trạng thái', st.label],
                  ['Địa chỉ', user.address],
                  ['Ngày tạo', formatDateTime(user.createdAt)],
                ].map(([k, v]) => (
                  <div key={k}>
                    <dt className="text-xs text-gray-500">{k}</dt>
                    <dd className="mt-0.5 break-words font-medium text-gray-900">{v || '—'}</dd>
                  </div>
                ))}
              </dl>
            )}

            {tab === 'orders' && (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[520px] text-left text-sm">
                  <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                    <tr>
                      <th className="px-6 py-3 font-medium">Mã đơn</th>
                      <th className="px-4 py-3 font-medium">Ngày đặt</th>
                      <th className="px-4 py-3 font-medium">Tổng tiền</th>
                      <th className="px-4 py-3 font-medium">Trạng thái</th>
                      <th className="px-4 py-3" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {ordersLoading && <tr><td colSpan={5} className="px-6 py-4"><div className="h-6 animate-pulse rounded bg-gray-100" /></td></tr>}
                    {!ordersLoading && orders.content.length === 0 && (
                      <tr><td colSpan={5} className="px-6 py-10 text-center text-gray-600">Tài khoản này chưa có đơn hàng nào.</td></tr>
                    )}
                    {!ordersLoading && orders.content.map((o) => (
                      <tr key={o.orderId} className="hover:bg-gray-50">
                        <td className="px-6 py-3 font-medium text-gray-900">{o.orderId}</td>
                        <td className="px-4 py-3 text-gray-600">{formatDate(o.orderDate)}</td>
                        <td className="px-4 py-3 font-semibold text-gray-900">{formatCurrency(o.totalAmount)}</td>
                        <td className="px-4 py-3"><StatusBadge status={o.status} /></td>
                        <td className="px-4 py-3 text-right">
                          <Link to={`/admin/orders/${o.orderId}`} aria-label={`Xem đơn ${o.orderId}`} className="inline-flex size-8 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-900">
                            <Eye size={18} strokeWidth={1.5} />
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {tab === 'activity' && (
              <div className="p-6">
                <ActivityList logs={logs} loading={logsLoading} error={logsError} />
                <Link to={auditLink(user.id ?? id, user.name || user.email)} className="mt-5 inline-block text-sm font-medium text-green-700 hover:text-green-800">Xem toàn bộ nhật ký của người này</Link>
              </div>
            )}          
            </section>

          {tab !== 'activity' && (
            <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-card">
              <h2 className="mb-5 text-lg font-semibold text-gray-900">Nhật ký hoạt động</h2>
              <ActivityList logs={logs} loading={logsLoading} error={logsError} />
              <Link to={auditLink(user.id ?? id, user.name || user.email)} className="mt-5 inline-block text-sm font-medium text-green-700 hover:text-green-800">Xem toàn bộ nhật ký của người này</Link>
            </section>
          )}
        </div>
      </div>

      <UserLockModal user={lockOpen ? user : null} loading={lockBusy} onConfirm={confirmLock} onClose={() => setLockOpen(false)} />
      <ConfirmModal
        open={deleteOpen}
        title="Xóa tài khoản?"
        confirmLabel="Xóa tài khoản"
        danger
        loading={deleteBusy}
        onConfirm={confirmDelete}
        onClose={() => setDeleteOpen(false)}
      >
        Tài khoản <b>{user?.name}</b> ({user?.email}) sẽ bị xóa vĩnh viễn cùng giỏ hàng. Nhật ký hoạt động cũ vẫn được giữ lại.
        Thao tác này không thể hoàn tác.
      </ConfirmModal>
    </div>
  );
}
