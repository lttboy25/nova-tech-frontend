import { Check } from 'lucide-react';

const formatPrice = (n) => (Number.isFinite(n) ? n.toLocaleString('vi-VN') + '₫' : 'Liên hệ');

function Placeholder() {
  return (
    <svg viewBox="0 0 200 150" className="img-placeholder" aria-hidden="true">
      <circle cx="100" cy="72" r="42" fill="#dcfce7" />
      <rect x="55" y="30" width="90" height="62" rx="6" fill="#fff" stroke="#6b7280" strokeWidth="2" />
      <rect x="61" y="36" width="78" height="50" rx="3" fill="none" stroke="#6b7280" strokeWidth="2" />
      <path d="M68 50h30M68 60h38M68 70h28" stroke="#6b7280" strokeWidth="2" />
      <path d="M40 100h120l-8 8H48z" fill="#fff" stroke="#6b7280" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}

export default function ProductCard({ product, onView, onAdd }) {
  return (
    <article className="product-card">
      <div className="product-img">
        {product.score != null && <span className="match-badge">Phù hợp {product.score}%</span>}
        {product.image ? <img src={product.image} alt={product.name} /> : <Placeholder />}
      </div>
      <div className="product-brand">{product.brand}</div>
      <h3 className="product-name">{product.name}</h3>
      <div className="product-price">{formatPrice(product.price)}</div>
      {product.highlights.length > 0 && (
        <ul className="product-points">
          {product.highlights.slice(0, 2).map((h) => (
            <li key={h}><Check size={16} /> <span>{h}</span></li>
          ))}
        </ul>
      )}
      <div className="product-actions">
        <button className="btn-outline" type="button" onClick={() => onView(product)}>Xem chi tiết</button>
        <button className="btn-primary" type="button" onClick={() => onAdd(product)}>Thêm vào giỏ</button>
      </div>
    </article>
  );
}
