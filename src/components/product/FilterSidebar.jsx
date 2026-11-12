import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import PriceRange from './PriceRange.jsx';

function Check({ checked, onChange, label, count, indent }) {
  return (
    <label className={`flex cursor-pointer items-center gap-2.5 py-1.5 text-sm text-gray-800 ${indent ? 'pl-6' : ''}`}>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 rounded border-gray-300 accent-green-600" />
      <span className="flex-1">{label}</span>
      {count != null && <span className="text-xs text-gray-400">{count}</span>}
    </label>
  );
}

const Section = ({ title, children }) => (
  <div className="border-t border-gray-200 pt-5 first:border-0 first:pt-0">
    <h3 className="mb-3 text-sm font-semibold text-gray-900">{title}</h3>
    {children}
  </div>
);

const BRAND_LIMIT = 6;

/**
 * filters: { categoryId, brandId, min, max, stock }  ('' = không lọc)
 * Backend nhận 1 categoryId + 1 brandId nên mỗi nhóm chỉ chọn được một mục.
 */
export default function FilterSidebar({ categories, brands, filters, onChange, onClear }) {
  const [brandQuery, setBrandQuery] = useState('');
  const [showAllBrands, setShowAllBrands] = useState(false);

  const shownBrands = useMemo(() => {
    const q = brandQuery.trim().toLowerCase();
    const list = q ? brands.filter((b) => b.name.toLowerCase().includes(q)) : brands;
    return q || showAllBrands ? list : list.slice(0, BRAND_LIMIT);
  }, [brands, brandQuery, showAllBrands]);
  const hiddenCount = brands.length - BRAND_LIMIT;

  const inStock = filters.stock !== 'out';
  const outStock = filters.stock !== 'in';
  const toggleStock = (which) => {
    let a = inStock, b = outStock;
    if (which === 'in') a = !a; else b = !b;
    if (!a && !b) { a = true; b = true; }
    onChange({ stock: a && b ? '' : a ? 'in' : 'out' });
  };

  return (
    <aside className="space-y-5 rounded-2xl border border-gray-200 bg-white p-5">
      <h2 className="text-lg font-semibold text-gray-900">Bộ lọc</h2>

      <Section title="Danh mục">
        {categories.length === 0 && <p className="text-sm text-gray-400">Chưa có danh mục</p>}
        {categories.map((c) => (
          <div key={c.id}>
            <Check label={c.name} count={c.count} checked={String(filters.categoryId) === String(c.id)}
              onChange={(v) => onChange({ categoryId: v ? c.id : '' })} />
            {c.children.map((ch) => (
              <Check key={ch.id} indent label={ch.name} count={ch.count} checked={String(filters.categoryId) === String(ch.id)}
                onChange={(v) => onChange({ categoryId: v ? ch.id : '' })} />
            ))}
          </div>
        ))}
      </Section>

      <Section title="Thương hiệu">
        <div className="relative mb-2">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input value={brandQuery} onChange={(e) => setBrandQuery(e.target.value)} placeholder="Tìm thương hiệu"
            className="h-10 w-full rounded-lg border border-gray-300 pl-9 pr-3 text-sm focus:border-green-600 focus:outline-none focus:ring-2 focus:ring-green-500/25" />
        </div>
        {shownBrands.map((b) => (
          <Check key={b.id} label={b.name} count={b.count} checked={String(filters.brandId) === String(b.id)}
            onChange={(v) => onChange({ brandId: v ? b.id : '' })} />
        ))}
        {!brandQuery && hiddenCount > 0 && (
          <button type="button" onClick={() => setShowAllBrands((v) => !v)} className="mt-1 text-sm font-medium text-green-700 hover:underline">
            {showAllBrands ? 'Thu gọn' : `Xem thêm ${hiddenCount} thương hiệu`}
          </button>
        )}
      </Section>

      <Section title="Khoảng giá">
        <PriceRange min={filters.min} max={filters.max} onCommit={onChange} />
      </Section>

      <Section title="Tình trạng">
        <Check label="Còn hàng" checked={inStock} onChange={() => toggleStock('in')} />
        <Check label="Hết hàng" checked={outStock} onChange={() => toggleStock('out')} />
      </Section>

      <button type="button" onClick={onClear}
        className="h-10 w-full rounded-lg border border-gray-300 text-sm font-medium text-gray-800 hover:border-green-600">
        Xóa bộ lọc
      </button>
    </aside>
  );
}
