import { Link } from 'react-router-dom';
import { ShoppingCart } from 'lucide-react';
import ProductImage from './ProductImage';
import { formatCurrency } from '../utils/format';

export default function ProductCard({ product, className = '' }) {
  const { id, name, brand, price, oldPrice, badge, kind } = product;
  return (
    <div className={`group relative flex flex-col rounded-xl border border-gray-200 bg-white p-2.5 shadow-card transition hover:border-green-200 hover:shadow-pop ${className}`}>
      <Link to={`/products/${id}`} className="block">
        <div className="relative">
          <ProductImage kind={kind} />
          {badge && (
            <span className="absolute left-2 top-2 rounded-full bg-green-600 px-2 py-0.5 text-xs font-medium text-white">
              {badge}
            </span>
          )}
        </div>
        <div className="px-1.5 pb-1 pt-3">
          <p className="text-xs text-gray-500">{brand}</p>
          <h3 className="mt-0.5 line-clamp-2 min-h-[40px] text-sm font-medium text-gray-900">{name}</h3>
        </div>
      </Link>
      <div className="mt-auto flex items-end justify-between px-1.5 pb-1.5 pt-2">
        <div>
          <p className="font-semibold text-green-700">{formatCurrency(price)}</p>
          {oldPrice && <p className="text-xs text-gray-400 line-through">{formatCurrency(oldPrice)}</p>}
        </div>
        {/* TODO: nối với API giỏ hàng khi làm trang giỏ hàng */}
        <button
          type="button"
          aria-label={`Thêm ${name} vào giỏ hàng`}
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-green-200 text-green-700 hover:bg-green-50"
        >
          <ShoppingCart size={18} strokeWidth={1.5} />
        </button>
      </div>
    </div>
  );
}
