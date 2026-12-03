import { Link } from 'react-router-dom';
import { Users, ShoppingCart, Flame } from 'lucide-react';
import ProductImage from './ProductImage';
import { formatPrice, discountPercent, isNewProduct } from '/src/utils/product.js';

function Badge({ product }) {
  const off = discountPercent(product.price, product.oldPrice);
  if (product.outOfStock) return <span className="rounded-full bg-gray-900 px-2.5 py-0.5 text-xs font-medium text-white">Hết hàng</span>;
  if (off) return <span className="rounded-full bg-green-600 px-2.5 py-0.5 text-xs font-semibold text-white">-{off}%</span>;
  if (isNewProduct(product.createdAt)) return <span className="rounded-full bg-green-600 px-2.5 py-0.5 text-xs font-semibold text-white">Mới</span>;
  return null;
}

export default function ProductCard({ product, view = 'grid', onAdd, className = '', showViews = false, showSold = false }) {
  const list = view === 'list';
  return (
      <Link
          to={`/products/${product.id}`}
          className={`group flex rounded-2xl border border-gray-200 bg-white p-3 transition hover:border-green-600/50 hover:shadow-sm ${list ? 'flex-row gap-4' : 'flex-col'} ${className}`}
      >
        <div className={`relative overflow-hidden rounded-xl bg-gray-50 ${list ? 'h-40 w-48 shrink-0' : 'aspect-[4/3.3] w-full'}`}>
          <div className="absolute left-3 top-3 z-10"><Badge product={product} /></div>
          <div className={`h-full w-full p-4 ${product.outOfStock ? 'opacity-50' : ''}`}>
            {/* Ưu tiên gọi primaryImageUrl từ BE, nếu không có mới dùng product.image */}
            <ProductImage src={product.primaryImageUrl || product.image} alt={product.name} category={product.category} name={product.name} iconSize={list ? 64 : 96} />
          </div>
        </div>

        <div className={`flex flex-1 flex-col ${list ? 'py-1' : 'px-1 pt-3'}`}>
          <span className="text-xs text-gray-500">{product.brand}</span>
          <h3 className="mt-0.5 line-clamp-2 min-h-[2.5rem] text-sm font-medium text-gray-900">{product.name}</h3>
          {showSold && product.sold > 0 && (
              <span className="mt-1 inline-flex items-center gap-1 text-xs text-orange-600" data-testid="product-sold">
                <Flame size={13} aria-hidden="true" /> Đã bán {product.sold.toLocaleString('vi-VN')}
              </span>
          )}
          {showViews && (product.interested ?? product.views) > 0 && (
              <span className="mt-1 inline-flex items-center gap-1 text-xs text-gray-500" data-testid="product-views">
                <Users size={13} aria-hidden="true" /> {(product.interested ?? product.views).toLocaleString('vi-VN')} người quan tâm
              </span>
          )}
          <div className="mt-auto flex items-end justify-between pt-3">
            <div>
              {product.hasVariants && <div className="text-[11px] font-medium text-gray-500">Nhiều phiên bản · từ</div>}
              <div className="text-base font-bold text-green-700">{formatPrice(product.price)}</div>
              {product.oldPrice > product.price && (
                  <div className="text-xs text-gray-400 line-through">{formatPrice(product.oldPrice)}</div>
              )}
            </div>
            <button
                type="button"
                disabled={product.outOfStock}
                aria-label={product.hasVariants ? `Chọn phiên bản ${product.name}` : `Thêm ${product.name} vào giỏ`}
                title={product.hasVariants ? 'Chọn phiên bản' : 'Thêm vào giỏ'}
                onClick={(e) => { e.preventDefault(); e.stopPropagation(); onAdd?.(product); }}
                className="flex h-9 w-9 items-center justify-center rounded-lg bg-green-50 text-green-700 hover:bg-green-100 disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-400"
            >
              <ShoppingCart size={18} strokeWidth={1.5} />
            </button>
          </div>
        </div>
      </Link>
  );
}

export function ProductCardSkeleton({ view = 'grid' }) {
  const list = view === 'list';
  return (
      <div className={`flex animate-pulse rounded-2xl border border-gray-200 bg-white p-3 ${list ? 'gap-4' : 'flex-col'}`}>
        <div className={`rounded-xl bg-gray-100 ${list ? 'h-40 w-48 shrink-0' : 'aspect-[4/3.3] w-full'}`} />
        <div className="flex-1 space-y-2 px-1 pt-3">
          <div className="h-3 w-12 rounded bg-gray-100" />
          <div className="h-4 w-full rounded bg-gray-100" />
          <div className="h-4 w-2/3 rounded bg-gray-100" />
          <div className="flex justify-between pt-3"><div className="h-5 w-24 rounded bg-gray-100" /><div className="h-9 w-9 rounded-lg bg-gray-100" /></div>
        </div>
      </div>
  );
}