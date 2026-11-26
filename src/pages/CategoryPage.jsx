import { useCallback, useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import AlertBanner from '../components/AlertBanner';
import Button from '../components/Button';
import ProductCard, { ProductCardSkeleton } from '../components/product/ProductCard.jsx';
import useAddToCart from '../hooks/useAddToCart';
import { useAuth } from '../hooks/useAuth';
import { getCategory, isManagerUser } from '../service/categoryService';
import { listProducts } from '../service/productApi';
import { CategoryIcon } from '../utils/categoryIcon';
import { parseApiError } from '../utils/apiError';

const PAGE_SIZE = 12;

// Trang công khai: GET /categories/{id} (tên, mô tả, trạng thái) + GET /products?categoryId=... (sản phẩm có id để vào chi tiết)
//  - Danh mục không tồn tại, hoặc đang ẩn (INACTIVE) với người không phải MANAGER -> "Không tìm thấy danh mục"
//  - MANAGER vẫn xem được danh mục ẩn, kèm thông báo khách hàng không thấy trang này
export default function CategoryPage() {
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const addItem = useAddToCart();
  const { user, loading: authLoading } = useAuth();
  const manager = isManagerUser(user);
  const page = Math.max(0, (parseInt(searchParams.get('page'), 10) || 1) - 1); // URL đánh số từ 1

  const [cat, setCat] = useState({ loading: true, error: null, item: null }); // error: { notFound, message }
  const [catKey, setCatKey] = useState(0);
  const [prod, setProd] = useState({ loading: true, error: '', items: [], total: 0 });
  const [prodKey, setProdKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setCat({ loading: true, error: null, item: null });
    getCategory(id)
      .then((item) => !cancelled && setCat({ loading: false, error: null, item: { ...item, id } }))
      .catch((err) => {
        if (cancelled) return;
        const { httpStatus, code, message } = parseApiError(err);
        const notFound = httpStatus === 404 || httpStatus === 400 || code === 1301 || code === 1900;
        setCat({ loading: false, error: { notFound, message }, item: null });
      });
    return () => { cancelled = true; };
  }, [id, catKey]);

  const hidden = !!cat.item && cat.item.status !== 'ACTIVE';
  const unavailable = !authLoading && hidden && !manager; // phòng khi BE chưa lọc
  const canShowProducts = !!cat.item && !authLoading && !unavailable;

  useEffect(() => {
    if (!canShowProducts) return undefined;
    let cancelled = false;
    setProd((s) => ({ ...s, loading: true, error: '' }));
    listProducts({ categoryId: id, sort: 'newest', page: page + 1, size: PAGE_SIZE })
      .then((r) => !cancelled && setProd({ loading: false, error: '', items: r.items ?? [], total: r.total ?? 0 }))
      .catch((err) => {
        if (cancelled) return;
        const message = err?.response ? parseApiError(err).message : err?.message || 'Không tải được sản phẩm.';
        setProd({ loading: false, error: message, items: [], total: 0 });
      });
    return () => { cancelled = true; };
  }, [canShowProducts, id, page, prodKey]);

  const totalPages = Math.max(1, Math.ceil(prod.total / PAGE_SIZE));

  // URL có page vượt quá số trang thật -> về trang cuối
  useEffect(() => {
    if (!prod.loading && !prod.error && prod.total > 0 && page >= totalPages) {
      setSearchParams(totalPages > 1 ? { page: String(totalPages) } : {}, { replace: true });
    }
  }, [prod.loading, prod.error, prod.total, page, totalPages, setSearchParams]);

  const goPage = (p) => {
    setSearchParams(p > 0 ? { page: String(p + 1) } : {});
    window.scrollTo({ top: 0 });
  };

  const crumb = (name) => (
    <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-1 text-sm text-gray-600">
      <Link to="/" className="hover:text-green-700">Trang chủ</Link>
      <ChevronRight size={14} aria-hidden="true" />
      <Link to="/products" className="hover:text-green-700">Sản phẩm</Link>
      {name && (
        <>
          <ChevronRight size={14} aria-hidden="true" />
          <span aria-current="page" className="font-medium text-gray-900">{name}</span>
        </>
      )}
    </nav>
  );

  const shell = (children) => <div className="mx-auto max-w-container px-4 py-6 sm:px-6">{children}</div>;

  // ----- Đang tải danh mục -----
  if (cat.loading || (cat.item && authLoading)) {
    return shell(
      <>
        {crumb()}
        <div className="h-24 animate-pulse rounded-2xl bg-gray-100" />
        <div className="mt-6 grid grid-cols-2 gap-5 lg:grid-cols-4">
          {Array.from({ length: 8 }, (_, i) => <ProductCardSkeleton key={i} />)}
        </div>
      </>
    );
  }

  // ----- Không tìm thấy / không khả dụng / lỗi -----
  if (cat.error || unavailable) {
    const notFound = unavailable || cat.error?.notFound;
    return shell(
      <>
        {crumb()}
        <div className="rounded-2xl border border-gray-200 bg-white px-4 py-16 text-center">
          <p className="text-lg font-semibold text-gray-900">{notFound ? 'Không tìm thấy danh mục' : 'Không tải được danh mục'}</p>
          <p className="mt-1 text-sm text-gray-600">
            {notFound ? 'Danh mục không tồn tại hoặc hiện không khả dụng.' : cat.error.message}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {!notFound && <Button onClick={() => setCatKey((n) => n + 1)}>Thử lại</Button>}
            <Button as={Link} to="/products" variant={notFound ? undefined : 'secondary'}>Xem tất cả sản phẩm</Button>
          </div>
        </div>
      </>
    );
  }

  const { item } = cat;

  return shell(
    <>
      {crumb(item.name)}

      {hidden && (
        <AlertBanner type="warning">
          Danh mục này đang bị ẩn. Khách hàng không nhìn thấy trang này.
        </AlertBanner>
      )}

      <header className="flex flex-wrap items-start justify-between gap-4 rounded-2xl bg-[#F4F8F5] p-5 sm:p-6">
        <div className="flex min-w-0 items-start gap-4">
          <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-white text-[#0B7A50] sm:size-16">
            <CategoryIcon name={item.name} size={28} />
          </span>
          <div className="min-w-0">
            <h1 className="break-words text-2xl font-semibold text-gray-900 sm:text-[28px] sm:leading-9">{item.name}</h1>
            {item.description && <p className="mt-1 text-sm text-gray-600">{item.description}</p>}
            {!prod.loading && !prod.error && <p className="mt-1 text-xs text-gray-500">{prod.total} sản phẩm</p>}
          </div>
        </div>
        <Link to={`/products?category=${id}`} className="text-sm font-semibold text-[#0B5D3F] hover:text-[#063B28]">
          Lọc nâng cao
        </Link>
      </header>

      <section className="mt-6" aria-label={`Sản phẩm thuộc ${item.name}`}>
        {prod.error ? (
          <div className="rounded-2xl border border-gray-200 bg-white px-4 py-12 text-center text-sm text-gray-600">
            {prod.error}{' '}
            <button type="button" onClick={() => setProdKey((n) => n + 1)} className="font-semibold text-[#0B7A50] hover:text-[#063B28]">Thử lại</button>
          </div>
        ) : prod.loading ? (
          <div className="grid grid-cols-2 gap-5 lg:grid-cols-4">
            {Array.from({ length: PAGE_SIZE }, (_, i) => <ProductCardSkeleton key={i} />)}
          </div>
        ) : prod.items.length === 0 ? (
          <div className="rounded-2xl border border-gray-200 bg-white px-4 py-16 text-center text-gray-600">
            Danh mục chưa có sản phẩm nào.
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-5 lg:grid-cols-4">
            {prod.items.map((p) => <ProductCard key={p.id} product={p} onAdd={addItem} />)}
          </div>
        )}

        {!prod.loading && !prod.error && totalPages > 1 && (
          <nav aria-label="Phân trang" className="mt-8 flex items-center justify-center gap-3">
            <Button variant="secondary" disabled={page === 0} onClick={() => goPage(page - 1)}>Trang trước</Button>
            <span className="text-sm text-gray-600">Trang {page + 1} / {totalPages}</span>
            <Button variant="secondary" disabled={page + 1 >= totalPages} onClick={() => goPage(page + 1)}>Trang sau</Button>
          </nav>
        )}
      </section>
    </>
  );
}