import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { ArrowLeft, Banknote, Eye, EyeOff, Layers, Package, Pencil, Search } from 'lucide-react';
import Button from '../../components/Button';
import Pagination from '../../components/order/Pagination';
import CategoryFormModal from '../../components/admin/CategoryFormModal';
import StatusPill from '../../components/admin/StatusPill';
import { useToast } from '../../context/ToastContext';
import { getCategory, getCategoryProducts, setCategoryActive } from '../../service/categoryService';
import { CategoryIcon } from '../../utils/categoryIcon';
import { formatCurrency, formatDate } from '../../utils/format';
import { parseApiError } from '../../utils/apiError';

const SIZE_OPTIONS = [8, 16, 32];

function Kpi({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center gap-4 rounded-xl border border-gray-200 bg-white p-5 shadow-card">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-green-50 text-green-700">
        <Icon size={22} strokeWidth={1.5} />
      </span>
      <div className="min-w-0">
        <p className="text-sm text-gray-600">{label}</p>
        <p className="truncate text-2xl font-semibold text-gray-900">{value}</p>
      </div>
    </div>
  );
}

function productStatus(p) {
  if (p.status && p.status !== 'ACTIVE') return { tone: 'neutral', label: 'Đang ẩn' };
  if ((p.stock ?? 0) <= 0) return { tone: 'danger', label: 'Hết hàng' };
  return { tone: 'success', label: 'Đang bán' };
}

export default function AdminCategoryDetailPage() {
  const { id } = useParams();
  const location = useLocation();
  const toast = useToast();
  // Danh sách truyền đường dẫn kèm bộ lọc sang đây; mở thẳng link chi tiết thì về danh sách mặc định
  const backTo = location.state?.from || '/admin/categories';

  const [category, setCategory] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null); // { notFound, message }
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(8);
  const [editing, setEditing] = useState(false);
  const [toggling, setToggling] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [c, p] = await Promise.all([getCategory(id), getCategoryProducts(id)]);
      setCategory({ ...c, id });
      setProducts(p);
    } catch (err) {
      const { httpStatus, code, message } = parseApiError(err);
      // 404 / mã 1301: không có danh mục; 400 / mã 1900: id sai định dạng
      setError({ notFound: httpStatus === 404 || httpStatus === 400 || code === 1301 || code === 1900, message });
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { setPage(0); }, [search, size]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q ? products.filter((p) => (p.name ?? '').toLowerCase().includes(q)) : products;
  }, [products, search]);
  const totalPages = Math.max(1, Math.ceil(filtered.length / size));
  const pageRows = filtered.slice(page * size, (page + 1) * size);
  const totalStock = products.reduce((sum, p) => sum + (p.stock ?? 0), 0);
  const showBrand = products.some((p) => p.brandName);

  const toggleStatus = async () => {
    const nextActive = category.status !== 'ACTIVE';
    setToggling(true);
    try {
      await setCategoryActive(id, nextActive);
      setCategory((c) => ({ ...c, status: nextActive ? 'ACTIVE' : 'INACTIVE' }));
      toast.success(nextActive ? 'Đã hiển thị danh mục' : 'Đã ẩn danh mục', category.name);
    } catch (err) {
      toast.error('Không thể đổi trạng thái', parseApiError(err).message);
    } finally {
      setToggling(false);
    }
  };

  const back = (
    <Link to={backTo} className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-green-700">
      <ArrowLeft size={16} /> Danh mục
    </Link>
  );

  if (loading) {
    return (
      <div>
        {back}
        <div className="h-32 animate-pulse rounded-xl bg-gray-100" />
        <div className="mt-4 h-64 animate-pulse rounded-xl bg-gray-100" />
      </div>
    );
  }

  if (error) {
    return (
      <div>
        {back}
        <div className="rounded-xl border border-gray-200 bg-white p-10 text-center">
          <p className="text-lg font-semibold text-gray-900">
            {error.notFound ? 'Không tìm thấy danh mục' : 'Không tải được danh mục'}
          </p>
          <p className="mt-1 text-sm text-gray-600">{error.notFound ? 'Danh mục không tồn tại hoặc đã bị xóa.' : error.message}</p>
          {!error.notFound && <Button className="mt-5" onClick={load}>Thử lại</Button>}
        </div>
      </div>
    );
  }

  const active = category.status === 'ACTIVE';

  return (
    <div>
      {back}

      <section className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-gray-200 bg-white p-5 shadow-card sm:p-6">
        <div className="flex min-w-0 items-start gap-4">
          <span className="flex size-14 shrink-0 items-center justify-center rounded-xl bg-green-50 text-green-700 sm:size-16">
            <CategoryIcon name={category.name} size={28} />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold text-gray-900">{category.name}</h1>
              <StatusPill tone={active ? 'success' : 'neutral'}>{active ? 'Hiển thị' : 'Đang ẩn'}</StatusPill>
            </div>
            <p className="mt-1 text-sm text-gray-600">{category.description || 'Chưa có mô tả.'}</p>
            <p className="mt-1 text-xs text-gray-500">
              Tổng {products.length} sản phẩm{category.createdAt ? ` · Tạo ngày ${formatDate(category.createdAt)}` : ''}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" icon={Pencil} onClick={() => setEditing(true)}>Sửa</Button>
          <Button variant="secondary" icon={active ? EyeOff : Eye} loading={toggling} onClick={toggleStatus}>
            {active ? 'Ẩn danh mục' : 'Hiện danh mục'}
          </Button>
        </div>
      </section>

      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <Kpi icon={Package} label="Số sản phẩm" value={products.length} />
        <Kpi icon={Layers} label="Tổng tồn kho" value={totalStock} />
        <Kpi icon={Banknote} label="Doanh thu tháng này" value="—" />
      </div>

      <section className="mt-4 rounded-xl border border-gray-200 bg-white shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3 p-4">
          <h2 className="text-base font-semibold text-gray-900">Sản phẩm thuộc danh mục</h2>
          <div className="relative w-full sm:w-[260px]">
            <Search size={18} strokeWidth={1.5} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm sản phẩm trong danh mục"
              aria-label="Tìm sản phẩm trong danh mục"
              className="h-10 w-full rounded-lg border border-gray-300 bg-white pl-10 pr-3 text-sm outline-none focus:border-green-600 focus:ring-2 focus:ring-green-500/25"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
              <tr>
                <th className="px-4 py-3 font-medium">Sản phẩm</th>
                {showBrand && <th className="px-4 py-3 font-medium">Thương hiệu</th>}
                <th className="px-4 py-3 font-medium">Giá bán</th>
                <th className="px-4 py-3 font-medium">Tồn</th>
                <th className="px-4 py-3 font-medium">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {pageRows.length === 0 && (
                <tr>
                  <td colSpan={showBrand ? 5 : 4} className="px-4 py-12 text-center text-gray-600">
                    {search ? 'Không tìm thấy sản phẩm phù hợp.' : 'Danh mục chưa có sản phẩm nào.'}
                  </td>
                </tr>
              )}
              {pageRows.map((p, i) => {
                const st = productStatus(p);
                const productId = p.productId ?? p.id; // chỉ có khi BE trả kèm id sản phẩm
                return (
                  <tr key={`${p.name}-${i}`} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-gray-50 text-green-600">
                          <CategoryIcon name={category.name} size={18} />
                        </span>
                        {productId ? (
                          <Link to={`/admin/products/${productId}`} className="font-medium text-gray-900 hover:text-green-700">{p.name}</Link>
                        ) : (
                          <span className="font-medium text-gray-900">{p.name}</span>
                        )}
                      </div>
                    </td>
                    {showBrand && <td className="px-4 py-3 text-gray-600">{p.brandName || '—'}</td>}
                    <td className="px-4 py-3 font-medium text-gray-900">{formatCurrency(p.price ?? 0)}</td>
                    <td className={`px-4 py-3 font-medium ${(p.stock ?? 0) <= 0 ? 'text-red-600' : 'text-gray-900'}`}>{p.stock ?? 0}</td>
                    <td className="px-4 py-3"><StatusPill tone={st.tone}>{st.label}</StatusPill></td>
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
            onChange={setPage}
            unit="sản phẩm"
            sizeOptions={SIZE_OPTIONS}
            onSizeChange={setSize}
          />
        </div>
      </section>

      <CategoryFormModal
        open={editing}
        mode="edit"
        category={category}
        onClose={() => setEditing(false)}
        onSaved={() => {
          setEditing(false);
          toast.success('Đã cập nhật danh mục');
          load();
        }}
      />
    </div>
  );
}