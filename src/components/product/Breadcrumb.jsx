import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

export default function Breadcrumb({ items }) {
  return (
    <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-sm text-gray-500">
      {items.map((it, i) => (
        <span key={i} className="flex items-center gap-1.5">
          {i > 0 && <ChevronRight size={14} />}
          {it.to && i < items.length - 1 ? (
            <Link to={it.to} className="hover:text-green-700">{it.label}</Link>
          ) : (
            <span className={i === items.length - 1 ? 'text-gray-900' : ''}>{it.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}
