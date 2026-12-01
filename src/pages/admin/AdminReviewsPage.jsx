import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, MessageSquareText, Search, Trash2, X } from 'lucide-react';
import Pagination from '../../components/order/Pagination';
import { ConfirmDeleteModal, Stars } from '../../components/product/ProductReviews';
import { useToast } from '../../context/ToastContext';
import { deleteReview, searchReviews } from '../../service/reviewApi';

const SIZE_OPTIONS = [10, 20, 50];
const RATINGS = [null, 5, 4, 3, 2, 1];

const formatDateTime = (v) => {
  if (!v) return '';
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' });
};

/** Manager: xem tất cả đánh giá, lọc theo sao / từ khóa, xóa đánh giá không phù hợp. */
export default function AdminReviewsPage() {
  const toast = useToast();
  const [keywordInput, setKeywordInput] = useState('');
  const [keyword, setKeyword] = useState('');
  const [rating, setRating] = useState(null);
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(20);
  const [data, setData] = useState({ items: [], total: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // gõ xong 400ms mới tìm
  useEffect(() => {
    const t = setTimeout(() => { setKeyword(keywordInput.trim()); setPage(0); }, 400);
    return () => clearTimeout(t);
  }, [keywordInput]);

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      setData(await searchReviews({ keyword: keyword || undefined, rating: rating ?? undefined, page, size }));
    } catch (e) {
      setError(e.message || 'Không tải được danh sách đánh giá');
    } finally {
      setLoading(false);
    }
  }, [keyword, rating, page, size]);

  useEffect(() => { load(); }, [load]);

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await deleteReview(toDelete.id);
      toast.success('Đã xóa đánh giá', `${toDelete.userName} – ${toDelete.productName}`);
      setToDelete(null);
      // xóa dòng cuối của trang cuối -> lùi 1 trang
      if (data.items.length === 1 && page > 0) setPage(page - 1); else load();
    } catch (e) {
      toast.error('Không xóa được đánh giá', e.message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Đánh giá sản phẩm</h1>
        <p className="mt-1 text-sm text-gray-500">Xem nhận xét của khách hàng và xóa các đánh giá không phù hợp.</p>
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-gray-200 bg-white p-4">
        <label className="flex h-10 min-w-[260px] flex-1 items-center gap-2 rounded-lg border border-gray-300 px-3 focus-within:border-green-600 focus-within:ring-2 focus-within:ring-green-500/25">
          <Search size={16} className="text-gray-400" />
          <input value={keywordInput} onChange={(e) => setKeywordInput(e.target.value)}
            placeholder="Tìm theo sản phẩm, khách hàng, email hoặc nội dung"
            className="w-full bg-transparent text-sm text-gray-900 outline-none" />
          {keywordInput && <button type="button" onClick={() => setKeywordInput('')} aria-label="Xóa từ khóa"><X size={16} className="text-gray-400" /></button>}
        </label>
        <div className="flex flex-wrap gap-2">
          {RATINGS.map((s) => (
            <button key={String(s)} type="button" onClick={() => { setRating(s); setPage(0); }}
              className={`h-10 rounded-lg border px-3 text-sm font-medium transition ${rating === s ? 'border-green-600 bg-green-50 text-green-700' : 'border-gray-300 text-gray-700 hover:border-gray-400'}`}>
              {s == null ? 'Tất cả' : `${s} sao`}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
        {loading ? (
          <div className="space-y-3 p-6">{[0, 1, 2].map((i) => <div key={i} className="h-14 animate-pulse rounded-lg bg-gray-100" />)}</div>
        ) : error ? (
          <div className="p-6 text-sm text-red-700">{error} <button type="button" onClick={load} className="ml-2 font-semibold underline">Thử lại</button></div>
        ) : data.items.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-16 text-center">
            <MessageSquareText size={36} className="text-gray-300" />
            <p className="mt-3 font-semibold text-gray-900">Không có đánh giá nào</p>
            <p className="mt-1 text-sm text-gray-500">{keyword || rating ? 'Thử đổi bộ lọc.' : 'Khách hàng chưa đánh giá sản phẩm nào.'}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-5 py-3 font-semibold">Sản phẩm</th>
                  <th className="px-5 py-3 font-semibold">Khách hàng</th>
                  <th className="px-5 py-3 font-semibold">Đánh giá</th>
                  <th className="px-5 py-3 font-semibold">Thời gian</th>
                  <th className="px-5 py-3 text-right font-semibold">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {data.items.map((r) => (
                  <tr key={r.id} className="align-top hover:bg-gray-50/60">
                    <td className="max-w-[220px] px-5 py-4">
                      <Link to={`/admin/products/${r.productId}`} className="font-medium text-gray-900 hover:text-green-700">{r.productName}</Link>
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-medium text-gray-900">{r.userName}</p>
                      <p className="text-xs text-gray-500">{r.userEmail}</p>
                    </td>
                    <td className="max-w-[360px] px-5 py-4">
                      <Stars value={r.rating} size={14} />
                      {r.comment
                        ? <p className="mt-1 line-clamp-3 whitespace-pre-line break-words text-gray-700" title={r.comment}>{r.comment}</p>
                        : <p className="mt-1 italic text-gray-400">Không có nhận xét</p>}
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-gray-600">
                      {formatDateTime(r.createdAt)}
                      {r.edited && <p className="text-xs text-gray-400">đã chỉnh sửa</p>}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-1">
                        <a href={`/products/${r.productId}`} target="_blank" rel="noreferrer" title="Xem trang sản phẩm"
                          className="flex size-9 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-900"><ExternalLink size={16} /></a>
                        <button type="button" onClick={() => setToDelete(r)} title="Xóa đánh giá" aria-label="Xóa đánh giá"
                          className="flex size-9 items-center justify-center rounded-lg text-gray-500 hover:bg-red-50 hover:text-red-600"><Trash2 size={16} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Pagination page={page} size={size} totalElements={data.total} totalPages={data.totalPages} onChange={setPage}
        unit="đánh giá" sizeOptions={SIZE_OPTIONS} onSizeChange={(n) => { setSize(n); setPage(0); }} />

      <ConfirmDeleteModal open={Boolean(toDelete)} loading={deleting} onConfirm={confirmDelete} onClose={() => setToDelete(null)} />
    </div>
  );
}
