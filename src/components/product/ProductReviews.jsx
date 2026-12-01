import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { BadgeCheck, Loader2, MessageSquareText, Pencil, Star, Trash2, X } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../context/ToastContext';
import {
  createReview, deleteReview, getMyReviewStatus, getReviewSummary, getReviews, updateReview,
} from '../../service/reviewApi';

const PAGE_SIZE = 5;
const MAX_COMMENT = 1000;
const RATING_LABELS = { 1: 'Rất tệ', 2: 'Tệ', 3: 'Bình thường', 4: 'Tốt', 5: 'Tuyệt vời' };

const formatDate = (v) => {
  if (!v) return '';
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
};

/** Hàng sao hiển thị, hỗ trợ số lẻ (4.5 -> 4 sao rưỡi). Dùng lại ở phần đầu trang chi tiết. */
export function Stars({ value = 0, size = 16, className = '' }) {
  return (
    <span className={`inline-flex gap-0.5 ${className}`} aria-label={`${value} trên 5 sao`}>
      {Array.from({ length: 5 }, (_, i) => {
        const fill = Math.max(0, Math.min(1, value - i));
        return (
          <span key={i} className="relative inline-block" style={{ width: size, height: size }}>
            <Star size={size} strokeWidth={0} fill="currentColor" className="absolute inset-0 text-gray-200" />
            <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
              <Star size={size} strokeWidth={0} fill="currentColor" className="text-amber-400" />
            </span>
          </span>
        );
      })}
    </span>
  );
}

function StarPicker({ value, onChange, disabled }) {
  const [hover, setHover] = useState(0);
  const shown = hover || value;
  return (
    <div className="flex items-center gap-3">
      <div className="flex" onMouseLeave={() => setHover(0)} role="radiogroup" aria-label="Chọn số sao">
        {[1, 2, 3, 4, 5].map((s) => (
          <button key={s} type="button" disabled={disabled} role="radio" aria-checked={value === s}
            aria-label={`${s} sao`} onMouseEnter={() => setHover(s)} onClick={() => onChange(s)}
            className="p-0.5 transition-transform hover:scale-110 disabled:cursor-not-allowed">
            <Star size={30} strokeWidth={0} fill="currentColor" className={s <= shown ? 'text-amber-400' : 'text-gray-200'} />
          </button>
        ))}
      </div>
      <span className="text-sm font-medium text-gray-700">{shown ? RATING_LABELS[shown] : 'Chọn số sao'}</span>
    </div>
  );
}

function Avatar({ name, src }) {
  if (src) return <img src={src} alt="" className="size-10 shrink-0 rounded-full object-cover" />;
  const initial = (name || '?').trim().split(/\s+/).pop()?.[0]?.toUpperCase() ?? '?';
  return <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-green-100 text-sm font-bold text-green-700">{initial}</span>;
}

function ReviewForm({ initial, submitting, onSubmit, onCancel }) {
  const [rating, setRating] = useState(initial?.rating ?? 0);
  const [comment, setComment] = useState(initial?.comment ?? '');
  const [error, setError] = useState('');

  const submit = (e) => {
    e.preventDefault();
    if (!rating) { setError('Vui lòng chọn số sao'); return; }
    if (comment.length > MAX_COMMENT) { setError(`Nhận xét tối đa ${MAX_COMMENT} ký tự`); return; }
    setError('');
    onSubmit({ rating, comment: comment.trim() });
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <StarPicker value={rating} onChange={(v) => { setRating(v); setError(''); }} disabled={submitting} />
      <div>
        <textarea value={comment} onChange={(e) => setComment(e.target.value)} disabled={submitting} rows={4}
          maxLength={MAX_COMMENT} placeholder="Chia sẻ trải nghiệm của bạn về sản phẩm: chất lượng, hiệu năng, đóng gói, giao hàng..."
          className="w-full resize-y rounded-xl border border-gray-300 px-4 py-3 text-sm text-gray-900 outline-none transition focus:border-green-600 focus:ring-2 focus:ring-green-100 disabled:bg-gray-50" />
        <div className="mt-1 flex justify-between text-xs text-gray-500">
          <span className="text-red-600">{error}</span>
          <span>{comment.length}/{MAX_COMMENT}</span>
        </div>
      </div>
      <div className="flex gap-3">
        <button type="submit" disabled={submitting}
          className="inline-flex h-11 items-center gap-2 rounded-lg bg-green-600 px-6 text-sm font-semibold text-white hover:bg-green-700 disabled:opacity-60">
          {submitting && <Loader2 size={16} className="animate-spin" />}
          {initial ? 'Lưu thay đổi' : 'Gửi đánh giá'}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} disabled={submitting}
            className="h-11 rounded-lg border border-gray-300 px-5 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-60">
            Hủy
          </button>
        )}
      </div>
    </form>
  );
}

export function ConfirmDeleteModal({ open, loading, onConfirm, onClose }) {
  const cancelRef = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    cancelRef.current?.focus();
    const onKey = (e) => { if (e.key === 'Escape' && !loading) onClose(); };
    window.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', onKey); };
  }, [open, loading, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]" onClick={loading ? undefined : onClose}>
      <div role="alertdialog" aria-modal="true" aria-labelledby="del-review-title"
        className="relative w-full max-w-[420px] rounded-2xl bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <button type="button" onClick={onClose} disabled={loading} aria-label="Đóng"
          className="absolute right-3 top-3 flex size-9 items-center justify-center rounded-full text-gray-500 hover:bg-gray-100 disabled:opacity-40">
          <X size={18} />
        </button>
        <span className="flex size-12 items-center justify-center rounded-full bg-red-50 text-red-600"><Trash2 size={22} /></span>
        <h3 id="del-review-title" className="mt-4 text-lg font-bold text-gray-900">Xóa đánh giá này?</h3>
        <p className="mt-1 text-sm text-gray-600">Đánh giá sẽ bị xóa vĩnh viễn và không thể khôi phục.</p>
        <div className="mt-6 flex gap-3">
          <button ref={cancelRef} type="button" onClick={onClose} disabled={loading}
            className="h-11 flex-1 rounded-lg border border-gray-300 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-60">Giữ lại</button>
          <button type="button" onClick={onConfirm} disabled={loading}
            className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-red-600 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60">
            {loading && <Loader2 size={16} className="animate-spin" />} Xóa đánh giá
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Tab "Đánh giá" ở trang chi tiết sản phẩm.
 * - Ai cũng xem: điểm trung bình, phân bố sao, danh sách (lọc theo sao, xem thêm).
 * - Customer đã nhận hàng: viết 1 đánh giá, sửa / xóa đánh giá của mình.
 * - Manager: xóa đánh giá không phù hợp.
 * onSummaryChange(summary) báo lên trang cha để cập nhật số sao / số đánh giá ở đầu trang.
 */
export default function ProductReviews({ productId, onSummaryChange }) {
  const { isAuthenticated, user } = useAuth();
  const toast = useToast();
  const location = useLocation();
  const isManager = String(user?.role ?? '').toUpperCase().includes('MANAGER');

  const [summary, setSummary] = useState(null);
  const [filter, setFilter] = useState(null);
  const [list, setList] = useState({ items: [], total: 0, last: true, page: 0 });
  const [listLoading, setListLoading] = useState(true);
  const [moreLoading, setMoreLoading] = useState(false);
  const [listError, setListError] = useState('');
  const [mine, setMine] = useState(null); // { canReview, reason, myReview }
  const [editing, setEditing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const summaryCb = useRef(onSummaryChange);
  summaryCb.current = onSummaryChange;

  const loadSummary = useCallback(async () => {
    try {
      const s = await getReviewSummary(productId);
      setSummary(s);
      summaryCb.current?.(s);
    } catch { /* phần tổng hợp lỗi thì vẫn hiện danh sách */ }
  }, [productId]);

  const loadPage = useCallback(async (page, rating, append) => {
    if (append) setMoreLoading(true); else setListLoading(true);
    setListError('');
    try {
      const r = await getReviews(productId, { rating: rating ?? undefined, page, size: PAGE_SIZE });
      setList((prev) => ({ items: append ? [...prev.items, ...r.items] : r.items, total: r.total, last: r.last, page }));
    } catch (e) {
      setListError(e.message || 'Không tải được đánh giá');
    } finally {
      setListLoading(false); setMoreLoading(false);
    }
  }, [productId]);

  const loadMine = useCallback(async () => {
    if (!isAuthenticated) { setMine(null); return; }
    try { setMine(await getMyReviewStatus(productId)); } catch { setMine(null); }
  }, [productId, isAuthenticated]);

  useEffect(() => { setFilter(null); setEditing(false); loadSummary(); }, [loadSummary]);
  useEffect(() => { loadPage(0, filter, false); }, [loadPage, filter]);
  useEffect(() => { loadMine(); }, [loadMine]);

  const refreshAll = () => Promise.all([loadSummary(), loadPage(0, filter, false), loadMine()]);

  const submit = async (data) => {
    setSubmitting(true);
    try {
      if (mine?.myReview && editing) {
        await updateReview(mine.myReview.id, data);
        toast.success('Đã cập nhật đánh giá');
      } else {
        await createReview(productId, data);
        toast.success('Cảm ơn bạn đã đánh giá!', 'Đánh giá của bạn đã được đăng.');
      }
      setEditing(false);
      await refreshAll();
    } catch (e) {
      toast.error('Không gửi được đánh giá', e.message);
    } finally {
      setSubmitting(false);
    }
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await deleteReview(toDelete.id);
      toast.success('Đã xóa đánh giá');
      setToDelete(null);
      setEditing(false);
      await refreshAll();
    } catch (e) {
      toast.error('Không xóa được đánh giá', e.message);
    } finally {
      setDeleting(false);
    }
  };

  const count = summary?.count ?? 0;
  const myId = mine?.myReview?.id;

  // ---- Khối "Đánh giá của bạn" ----
  let myBlock = null;
  if (!isAuthenticated) {
    myBlock = (
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-gray-600">Đăng nhập để viết đánh giá cho sản phẩm bạn đã mua.</p>
        <Link to="/login" state={{ from: location }}
          className="inline-flex h-10 items-center rounded-lg bg-green-600 px-5 text-sm font-semibold text-white hover:bg-green-700">Đăng nhập</Link>
      </div>
    );
  } else if (!mine) {
    myBlock = <p className="flex items-center gap-2 text-sm text-gray-500"><Loader2 size={16} className="animate-spin" /> Đang kiểm tra...</p>;
  } else if (mine.myReview && !editing) {
    const r = mine.myReview;
    myBlock = (
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-semibold text-gray-900">Đánh giá của bạn</p>
          <div className="flex gap-2">
            <button type="button" onClick={() => setEditing(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-gray-300 px-3 text-sm font-medium text-gray-700 hover:bg-gray-50"><Pencil size={14} /> Sửa</button>
            <button type="button" onClick={() => setToDelete(r)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-red-200 px-3 text-sm font-medium text-red-600 hover:bg-red-50"><Trash2 size={14} /> Xóa</button>
          </div>
        </div>
        <div className="mt-2 flex items-center gap-2"><Stars value={r.rating} /> <span className="text-sm text-gray-600">{RATING_LABELS[r.rating]}</span></div>
        {r.comment && <p className="mt-2 whitespace-pre-line text-sm leading-6 text-gray-700">{r.comment}</p>}
      </div>
    );
  } else if (mine.canReview || editing) {
    myBlock = (
      <div>
        <p className="mb-3 text-sm font-semibold text-gray-900">{editing ? 'Sửa đánh giá của bạn' : 'Viết đánh giá của bạn'}</p>
        <ReviewForm key={editing ? `edit-${myId}` : 'new'} initial={editing ? mine.myReview : null}
          submitting={submitting} onSubmit={submit} onCancel={editing ? () => setEditing(false) : null} />
      </div>
    );
  } else {
    myBlock = <p className="text-sm text-gray-600">{mine.reason || 'Bạn chưa thể đánh giá sản phẩm này.'}</p>;
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[320px_1fr]">
      {/* Tổng hợp */}
      <aside className="h-fit rounded-2xl border border-gray-200 p-6">
        <div className="flex items-end gap-2">
          <span className="text-5xl font-bold text-gray-900">{summary?.average != null ? summary.average.toFixed(1) : '0.0'}</span>
          <span className="pb-1.5 text-gray-500">/ 5</span>
        </div>
        <Stars value={summary?.average ?? 0} size={20} className="mt-2" />
        <p className="mt-1 text-sm text-gray-500">{count} đánh giá</p>

        <div className="mt-5 space-y-2">
          {[5, 4, 3, 2, 1].map((s) => {
            const n = summary?.counts?.[s] ?? 0;
            const pct = count ? Math.round((n / count) * 100) : 0;
            const active = filter === s;
            return (
              <button key={s} type="button" disabled={!n && !active} onClick={() => setFilter(active ? null : s)}
                className={`flex w-full items-center gap-3 rounded-lg px-2 py-1 text-sm transition ${active ? 'bg-green-50 ring-1 ring-green-200' : 'hover:bg-gray-50'} disabled:cursor-default disabled:hover:bg-transparent`}>
                <span className="flex w-8 items-center gap-0.5 text-gray-700">{s}<Star size={12} strokeWidth={0} fill="currentColor" className="text-amber-400" /></span>
                <span className="h-2 flex-1 overflow-hidden rounded-full bg-gray-100">
                  <span className="block h-full rounded-full bg-amber-400" style={{ width: `${pct}%` }} />
                </span>
                <span className="w-8 text-right text-gray-500">{n}</span>
              </button>
            );
          })}
        </div>
      </aside>

      <div className="min-w-0 space-y-6">
        <section className="rounded-2xl border border-gray-200 bg-gray-50/60 p-5">{myBlock}</section>

        {/* Bộ lọc */}
        <div className="flex flex-wrap gap-2">
          {[null, 5, 4, 3, 2, 1].map((s) => (
            <button key={String(s)} type="button" onClick={() => setFilter(s)}
              className={`h-9 rounded-full border px-4 text-sm font-medium transition ${filter === s ? 'border-green-600 bg-green-50 text-green-700' : 'border-gray-300 text-gray-700 hover:border-gray-400'}`}>
              {s == null ? 'Tất cả' : `${s} sao`}
            </button>
          ))}
        </div>

        {/* Danh sách */}
        {listLoading ? (
          <div className="space-y-4">
            {[0, 1].map((i) => <div key={i} className="h-24 animate-pulse rounded-2xl bg-gray-100" />)}
          </div>
        ) : listError ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
            {listError} <button type="button" onClick={() => loadPage(0, filter, false)} className="ml-2 font-semibold underline">Thử lại</button>
          </div>
        ) : list.items.length === 0 ? (
          <div className="flex flex-col items-center rounded-2xl border border-dashed border-gray-300 px-6 py-12 text-center">
            <MessageSquareText size={36} className="text-gray-300" />
            <p className="mt-3 font-semibold text-gray-900">{filter ? `Chưa có đánh giá ${filter} sao` : 'Chưa có đánh giá nào'}</p>
            <p className="mt-1 text-sm text-gray-500">{filter ? 'Thử chọn mức sao khác.' : 'Hãy là người đầu tiên đánh giá sau khi nhận hàng.'}</p>
          </div>
        ) : (
          <ul className="divide-y divide-gray-100 rounded-2xl border border-gray-200">
            {list.items.map((r) => (
              <li key={r.id} className="flex gap-4 p-5">
                <Avatar name={r.userName} src={r.avatar} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="font-semibold text-gray-900">{r.userName}</span>
                    {r.id === myId && <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700">Bạn</span>}
                    <span className="inline-flex items-center gap-1 text-xs text-green-700"><BadgeCheck size={14} /> Đã mua hàng</span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-gray-500">
                    <Stars value={r.rating} size={14} />
                    <span>{formatDate(r.createdAt)}</span>
                    {r.edited && <span>(đã chỉnh sửa)</span>}
                  </div>
                  {r.comment
                    ? <p className="mt-2 whitespace-pre-line break-words text-sm leading-6 text-gray-700">{r.comment}</p>
                    : <p className="mt-2 text-sm italic text-gray-400">Không có nhận xét</p>}
                </div>
                {isManager && r.id !== myId && (
                  <button type="button" onClick={() => setToDelete(r)} aria-label="Xóa đánh giá" title="Xóa đánh giá (Manager)"
                    className="flex size-9 shrink-0 items-center justify-center rounded-lg text-gray-400 hover:bg-red-50 hover:text-red-600">
                    <Trash2 size={16} />
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}

        {!listLoading && !listError && !list.last && (
          <div className="text-center">
            <button type="button" disabled={moreLoading} onClick={() => loadPage(list.page + 1, filter, true)}
              className="inline-flex h-11 items-center gap-2 rounded-lg border border-gray-300 px-6 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-60">
              {moreLoading && <Loader2 size={16} className="animate-spin" />}
              Xem thêm đánh giá ({list.total - list.items.length})
            </button>
          </div>
        )}
      </div>

      <ConfirmDeleteModal open={Boolean(toDelete)} loading={deleting} onConfirm={confirmDelete} onClose={() => setToDelete(null)} />
    </div>
  );
}
