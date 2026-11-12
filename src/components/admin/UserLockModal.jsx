import { useEffect, useState } from 'react';
import { Lock, LockOpen, TriangleAlert } from 'lucide-react';
import Button from '../Button';
import TextArea from '../TextArea';
import { LOCK_REASON_SUPPORTED } from '../../service/userService';

// Khóa: hỏi lý do (khi BE hỗ trợ). Mở khóa: chỉ xác nhận.
export default function UserLockModal({ user, loading, onConfirm, onClose }) {
  const [reason, setReason] = useState('');
  const [touched, setTouched] = useState(false);
  const locking = user?.status !== 'INACTIVE';

  useEffect(() => {
    setReason('');
    setTouched(false);
  }, [user]);

  useEffect(() => {
    if (!user) return undefined;
    const onKey = (e) => e.key === 'Escape' && !loading && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [user, loading, onClose]);

  if (!user) return null;

  const needReason = locking && LOCK_REASON_SUPPORTED;
  const error = needReason && touched && !reason.trim() ? 'Vui lòng nhập lý do khóa.' : '';

  const submit = () => {
    if (needReason && !reason.trim()) return setTouched(true);
    onConfirm(reason.trim());
  };

  const Icon = locking ? TriangleAlert : LockOpen;

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-gray-900/40 p-4" onMouseDown={loading ? undefined : onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="lock-title"
        className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-pop"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-4">
          <span className={`flex size-11 shrink-0 items-center justify-center rounded-full ${locking ? 'bg-amber-50 text-amber-500' : 'bg-green-50 text-green-700'}`}>
            <Icon size={22} strokeWidth={1.5} />
          </span>
          <div>
            <h2 id="lock-title" className="text-lg font-semibold text-gray-900">
              {locking ? 'Khóa' : 'Mở khóa'} tài khoản {user.name}?
            </h2>
            <p className="mt-1 text-sm text-gray-600">
              {locking
                ? 'Người dùng sẽ không thể đăng nhập cho đến khi bạn mở khóa. Các đơn hàng đang xử lý không bị ảnh hưởng.'
                : 'Người dùng sẽ có thể đăng nhập và sử dụng tài khoản trở lại.'}
            </p>
          </div>
        </div>

        {needReason && (
          <div className="mt-5">
            <label htmlFor="lock-reason" className="mb-1.5 block text-sm font-medium text-gray-900">
              Lý do khóa <span className="text-red-600">*</span>
            </label>
            <TextArea
              id="lock-reason"
              rows={3}
              autoFocus
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              error={error}
              placeholder="Nhập lý do khóa tài khoản"
            />
            <p className="mt-1.5 text-xs text-gray-500">Lý do sẽ được ghi vào nhật ký hệ thống.</p>
          </div>
        )}

        <div className="mt-6 flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose} disabled={loading}>Hủy</Button>
          <Button
            icon={locking ? Lock : LockOpen}
            loading={loading}
            onClick={submit}
            className={locking ? '!bg-red-600 hover:!bg-red-700' : ''}
          >
            {locking ? 'Khóa tài khoản' : 'Mở khóa'}
          </Button>
        </div>
      </div>
    </div>
  );
}
