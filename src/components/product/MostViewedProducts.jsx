import { useEffect, useState } from 'react';
import { Eye } from 'lucide-react';
import ProductCard, { ProductCardSkeleton } from './ProductCard';
import { getTopProducts } from '../../service/productApi';

/**
 * Lấy danh sách sản phẩm được xem nhiều nhất từ dữ liệu user tracking (VIEW_PRODUCT).
 * categoryId: chỉ lấy trong danh mục đó (trang /products?category=...).
 * Lỗi -> trả danh sách rỗng (khối đề xuất chỉ ẩn đi, không hiện lỗi cho khách).
 */
export function useMostViewed({ days = 30, limit = 4, categoryId = '', enabled = true } = {}) {
  const [state, setState] = useState({ loading: enabled, items: [] });
  useEffect(() => {
    if (!enabled) { setState({ loading: false, items: [] }); return undefined; }
    let cancelled = false;
    setState((s) => ({ ...s, loading: true }));
    getTopProducts({ days, limit, categoryId: categoryId || undefined })
      .catch(() => [])
      .then((items) => !cancelled && setState({ loading: false, items: items.slice(0, limit) }));
    return () => { cancelled = true; };
  }, [days, limit, categoryId, enabled]);
  return state;
}

/** Khối "Được xem nhiều nhất" dùng ở trang danh sách sản phẩm. */
export default function MostViewedProducts({ categoryId = '', categoryName, limit = 4, onAdd, className = '' }) {
  const { loading, items } = useMostViewed({ limit, categoryId });
  // Chỉ đề xuất khi đã có lượt xem thật (views > 0) — tránh trùng với danh sách bên dưới
  const viewed = items.filter((p) => p.views > 0);
  if (!loading && viewed.length === 0) return null;

  return (
    <section aria-labelledby="most-viewed-title" className={`rounded-2xl border border-green-100 bg-green-50/40 p-4 ${className}`}>
      <div className="mb-3 flex items-center gap-2">
        <Eye size={18} className="text-green-700" aria-hidden="true" />
        <h2 id="most-viewed-title" className="text-base font-semibold text-gray-900">
          Được xem nhiều nhất{categoryName ? ` trong ${categoryName}` : ''}
        </h2>
        <span className="text-xs text-gray-500">· 30 ngày qua</span>
      </div>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {loading
          ? Array.from({ length: limit }, (_, i) => <ProductCardSkeleton key={i} />)
          : viewed.map((p) => <ProductCard key={p.id} product={p} onAdd={onAdd} showViews />)}
      </div>
    </section>
  );
}
