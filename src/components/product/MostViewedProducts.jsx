import { Flame } from 'lucide-react';
import ProductCard, { ProductCardSkeleton } from './ProductCard';
import useMostViewed from '../../hooks/useMostViewed';

/** Khối "Được quan tâm nhất" (xếp theo điểm user tracking) dùng ở trang danh sách sản phẩm. */
export default function MostViewedProducts({ categoryId = '', categoryName, limit = 4, onAdd, className = '' }) {
  const { loading, items } = useMostViewed({ limit, categoryId });
  // Chỉ đề xuất sản phẩm đã có người quan tâm thật (score > 0) — tránh trùng với danh sách bên dưới
  const viewed = items.filter((p) => p.score > 0);
  if (!loading && viewed.length === 0) return null;

  return (
    <section aria-labelledby="most-viewed-title" className={`rounded-2xl border border-green-100 bg-green-50/40 p-4 ${className}`}>
      <div className="mb-3 flex items-center gap-2">
        <Flame size={18} className="text-green-700" aria-hidden="true" />
        <h2 id="most-viewed-title" className="text-base font-semibold text-gray-900">
          Được quan tâm nhất{categoryName ? ` trong ${categoryName}` : ''}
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
