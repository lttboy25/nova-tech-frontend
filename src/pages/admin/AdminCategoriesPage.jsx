import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { Eye, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import Button from '../../components/Button';
import AlertBanner from '../../components/AlertBanner';
import ConfirmModal from '../../components/order/ConfirmModal';
import Pagination from '../../components/order/Pagination';
import CategoryFormModal from '../../components/admin/CategoryFormModal';
import StatusPill from '../../components/admin/StatusPill';
import Switch from '../../components/admin/Switch';
import { useToast } from '../../context/ToastContext';
import { deleteCategory, listCategories, setCategoryActive } from '../../service/categoryService';
import { CategoryIcon } from '../../utils/categoryIcon';
import { formatDate } from '../../utils/format';
import { parseApiError } from '../../utils/apiError';

const SIZE_OPTIONS = [10, 20, 50];
const STATUSES = ['ALL', 'ACTIVE', 'INACTIVE'];
// Giá trị mặc định KHÔNG ghi lên URL cho gọn
const DEFAULTS = { q: '', status: 'ALL', page: 1, size: 20 };

const field =
  'h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-900 outline-none focus:border-green-600 focus:ring-2 focus:ring-green-500/25';

export default function AdminCategoriesPage() {
  const toast = useToast();
  const location = useLocation();
  const [params, setParams] = useSearchParams();

  // ===== Bộ lọc nằm trên URL: quay lại từ trang chi tiết / F5 / chia sẻ link đều giữ nguyên =====
  const query = (params.get('q') ?? '').trim();
  const status = STATUSES.includes(params.get('status')) ? params.get('status') : 'ALL';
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

  // Ô tìm kiếm: gõ ở state cục bộ, sau 300ms mới ghi lên URL (và gọi API tìm theo tên)
  const [search, setSearch] = useState(query);
  const pushed = useRef(query);
  useEffect(() => {
    const t = setTimeout(() => {
      const v = search.trim();
      if (v !== pushed.current) {
        pushed.current = v;
        updateParams({ q: v });
      }
    }, 300);
    return () => clearTimeout(t);
  }, [search, updateParams]);
  useEffect(() => {
    if (query !== pushed.current) {
      pushed.current = query;
      setSearch(query);
    }
  }, [query]);

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [editor, setEditor] = useState(null); // { mode: 'create' | 'edit', category? }
  const [deleting, setDeleting] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [togglingId, setTogglingId] = useState(null);
  const [flashId, setFlashId] = useState(null); // tô đỏ dòng vừa xóa thất bại

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      setRows(await listCategories(query));
    } catch (err) {
      setLoadError(parseApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, [query]);

  useEffect(() => { load(); }, [load]);

  const filtered = useMemo(() => rows.filter((r) => status === 'ALL' || r.status === status), [rows, status]);
  const totalPages = Math.max(1, Math.ceil(filtered.length / size));
  const pageRows = filtered.slice(page * size, (page + 1) * size);
  const showCreatedAt = rows.some((r) => r.createdAt);
  const missingId = rows.some((r) => !r.id);

  // URL có page vượt quá số trang thật -> kéo về trang cuối
  useEffect(() => {
    if (!loading && !loadError && page > 0 && page >= totalPages) updateParams({ page: totalPages }, { resetPage: false });
  }, [loading, loadError, page, totalPages, updateParams]);

  // Đường dẫn danh sách hiện tại (kèm bộ lọc) để trang chi tiết biết đường quay lại
  const backState = { from: location.pathname + location.search };

  const handleToggle = async (c) => {
    const next = c.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    setTogglingId(c.id);
    setRows((rs) => rs.map((r) => (r.id === c.id ? { ...r, status: next } : r))); // cập nhật ngay, lỗi thì hoàn lại
    try {
      await setCategoryActive(c.id, next === 'ACTIVE');
      toast.success(next === 'ACTIVE' ? 'Đã hiển thị danh mục' : 'Đã ẩn danh mục', c.name);
    } catch (err) {
      setRows((rs) => rs.map((r) => (r.id === c.id ? { ...r, status: c.status } : r)));
      toast.error('Không thể đổi trạng thái', parseApiError(err).message);
    } finally {
      setTogglingId(null);
    }
  };

  const flash = (id) => {
    setFlashId(id);
    setTimeout(() => setFlashId(null), 3500);
  };

  // Còn sản phẩm: báo lý do ngay (nút luôn bấm được để người dùng hiểu vì sao không xóa được)
  const requestDelete = (c) => {
    if ((c.productCount ?? 0) > 0) {
      toast.error('Không thể xóa danh mục', `Danh mục “${c.name}” còn ${c.productCount} sản phẩm. Hãy chuyển hoặc xóa các sản phẩm trước.`);
      flash(c.id);
      return;
    }
    setDeleting(c);
  };

  const handleDelete = async () => {
    const c = deleting;
    setDeleteBusy(true);
    try {
      await deleteCategory(c.id);
      setRows((rs) => rs.filter((r) => r.id !== c.id));
      toast.success('Đã xóa danh mục', c.name);
      setDeleting(null);
    } catch (err) {
      const { httpStatus, message } = parseApiError(err);
      setDeleting(null);
      if (httpStatus === 400 || httpStatus === 409) {
        // BE từ chối vì còn sản phẩm (số liệu trên màn hình có thể đã cũ)
        toast.error(
          'Không thể xóa danh mục',
          c.productCount ? `Danh mục còn ${c.productCount} sản phẩm.` : 'Danh mục vẫn còn sản phẩm.'
        );
        flash(c.id);
      } else if (httpStatus === 404) {
        toast.error('Danh mục không còn tồn tại', 'Danh sách sẽ được tải lại.');
        load();
      } else {
        toast.error('Không thể xóa danh mục', message);
      }
    } finally {
      setDeleteBusy(false);
    }
  };

  const handleSaved = (mode, info) => {
    setEditor(null);
    if (info?.statusFailed) {
      toast.error('Đã thêm danh mục nhưng chưa ẩn được', 'Hãy dùng công tắc trong danh sách để ẩn danh mục.');
    } else {
      toast.success(mode === 'edit' ? 'Đã cập nhật danh mục' : 'Đã thêm danh mục');
    }
    load();
  };

  const iconBtn =
    'flex size-8 items-center justify-center rounded-lg text-gray-500 transition hover:bg-gray-100 hover:text-gray-900 disabled:cursor-not-allowed disabled:text-gray-300 disabled:hover:bg-transparent';

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900 sm:text-[28px] sm:leading-9">Quản lý danh mục</h1>
          <p className="mt-1 text-sm text-gray-600">Tổ chức sản phẩm theo nhóm để khách hàng dễ tìm kiếm.</p>
        </div>
        <Button icon={Plus} onClick={() => setEditor({ mode: 'create' })}>Thêm danh mục</Button>
      </div>

      {missingId && (
        <AlertBanner type="warning">
          API <code>GET /categories</code> chưa trả <code>categoryId</code> nên chưa thể sửa, xóa, đổi trạng thái hay xem chi tiết.
          Cần cập nhật <code>CategoryResponse</code> ở BE.
        </AlertBanner>
      )}

      <section className="rounded-xl border border-gray-200 bg-white shadow-card">
        <div className="flex flex-wrap gap-3 p-4">
          <div className="relative min-w-[220px] flex-1 sm:max-w-[300px]">
            <Search size={18} strokeWidth={1.5} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm theo tên danh mục"
              aria-label="Tìm theo tên danh mục"
              className={`${field} w-full pl-10`}
            />
          </div>
          <select value={status} onChange={(e) => updateParams({ status: e.target.value })} aria-label="Lọc theo trạng thái" className={field}>
            <option value="ALL">Trạng thái: Tất cả</option>
            <option value="ACTIVE">Trạng thái: Hiển thị</option>
            <option value="INACTIVE">Trạng thái: Đang ẩn</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
              <tr>
                <th className="px-4 py-3 font-medium">Tên danh mục</th>
                <th className="px-4 py-3 font-medium">Mô tả</th>
                <th className="px-4 py-3 font-medium">Số sản phẩm</th>
                <th className="px-4 py-3 font-medium">Trạng thái</th>
                {showCreatedAt && <th className="px-4 py-3 font-medium">Ngày tạo</th>}
                <th className="px-4 py-3 text-right font-medium">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {loading &&
                Array.from({ length: 5 }, (_, i) => (
                  <tr key={i}>
                    <td colSpan={6} className="px-4 py-4"><div className="h-6 animate-pulse rounded bg-gray-100" /></td>
                  </tr>
                ))}

              {!loading && loadError && (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-gray-600">
                    {loadError}{' '}
                    <button type="button" onClick={load} className="font-medium text-green-700 hover:text-green-800">Thử lại</button>
                  </td>
                </tr>
              )}

              {!loading && !loadError && pageRows.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-gray-600">
                    {query || status !== 'ALL' ? 'Không tìm thấy danh mục phù hợp.' : 'Chưa có danh mục nào.'}
                  </td>
                </tr>
              )}

              {!loading &&
                pageRows.map((c) => {
                  const hasProducts = (c.productCount ?? 0) > 0;
                  const active = c.status === 'ACTIVE';
                  return (
                    <tr key={c.id ?? c.name} className={`transition-colors ${flashId === c.id ? 'bg-red-50' : 'hover:bg-gray-50'}`}>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-green-50 text-green-700">
                            <CategoryIcon name={c.name} />
                          </span>
                          {c.id ? (
                            <Link to={`/admin/categories/${c.id}`} state={backState} className="font-medium text-gray-900 hover:text-green-700">{c.name}</Link>
                          ) : (
                            <span className="font-medium text-gray-900">{c.name}</span>
                          )}
                        </div>
                      </td>
                      <td className="max-w-[280px] px-4 py-3 text-gray-600">
                        <span className="block truncate" title={c.description}>{c.description || '—'}</span>
                      </td>
                      <td className="px-4 py-3 font-medium text-gray-900">{c.productCount ?? '—'}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <Switch
                            label={`Hiển thị ${c.name}`}
                            checked={active}
                            disabled={!c.id || togglingId === c.id}
                            onChange={() => handleToggle(c)}
                          />
                          <StatusPill tone={active ? 'success' : 'neutral'}>{active ? 'Hiển thị' : 'Đang ẩn'}</StatusPill>
                        </div>
                      </td>
                      {showCreatedAt && <td className="px-4 py-3 text-gray-600">{formatDate(c.createdAt)}</td>}
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1">
                          {c.id ? (
                            <Link to={`/admin/categories/${c.id}`} state={backState} aria-label={`Xem ${c.name}`} title="Xem chi tiết" className={iconBtn}>
                              <Eye size={18} strokeWidth={1.5} />
                            </Link>
                          ) : (
                            <span className={`${iconBtn} cursor-not-allowed text-gray-300`}><Eye size={18} strokeWidth={1.5} /></span>
                          )}
                          <button type="button" aria-label={`Sửa ${c.name}`} title="Sửa" disabled={!c.id} onClick={() => setEditor({ mode: 'edit', category: c })} className={iconBtn}>
                            <Pencil size={18} strokeWidth={1.5} />
                          </button>
                          <button
                            type="button"
                            aria-label={`Xóa ${c.name}`}
                            title={hasProducts ? 'Danh mục còn sản phẩm nên chưa thể xóa' : 'Xóa'}
                            disabled={!c.id}
                            onClick={() => requestDelete(c)}
                            className={`${iconBtn} ${hasProducts ? 'text-gray-400' : ''} hover:!bg-red-50 hover:!text-red-600`}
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

        <div className="border-t border-gray-200 px-4 pb-4">
          <Pagination
            page={page}
            size={size}
            totalElements={filtered.length}
            totalPages={totalPages}
            onChange={(p) => updateParams({ page: p + 1 }, { resetPage: false })}
            unit="danh mục"
            sizeOptions={SIZE_OPTIONS}
            onSizeChange={(s) => updateParams({ size: s })}
          />
        </div>
      </section>

      <CategoryFormModal
        open={!!editor}
        mode={editor?.mode}
        category={editor?.category}
        onClose={() => setEditor(null)}
        onSaved={handleSaved}
      />

      <ConfirmModal
        open={!!deleting}
        icon={Trash2}
        danger
        title={`Xóa danh mục ${deleting?.name ?? ''}?`}
        confirmLabel="Xóa danh mục"
        cancelLabel="Hủy"
        loading={deleteBusy}
        onConfirm={handleDelete}
        onClose={() => setDeleting(null)}
      >
        {deleting?.productCount === 0 ? 'Danh mục chưa có sản phẩm nào. ' : ''}
        Sau khi xóa sẽ không thể khôi phục.
        {deleting?.productCount == null && ' Nếu danh mục còn sản phẩm, hệ thống sẽ từ chối xóa.'}
      </ConfirmModal>
    </div>
  );
}