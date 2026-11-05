import { Link } from 'react-router-dom';

export default function Logo({ className = '' }) {
  return (
    <Link to="/" className={`inline-flex items-center gap-2 ${className}`} aria-label="NOVATECH – Trang chủ">
      <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className="h-7 w-7 shrink-0 sm:h-8 sm:w-8">
        <path
          d="M16 2.5 28 9.25v13.5L16 29.5 4 22.75V9.25L16 2.5Z"
          fill="#16A34A"
          stroke="#16A34A"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <rect x="11" y="11" width="10" height="10" rx="2" stroke="#fff" strokeWidth="1.6" />
        <rect x="14.2" y="14.2" width="3.6" height="3.6" rx="0.8" fill="#fff" />
        <path d="M14 8.5v2.5M18 8.5v2.5M14 21v2.5M18 21v2.5" stroke="#fff" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
      <span className="text-xl font-bold tracking-tight text-gray-900 sm:text-2xl">
        NOVA<span className="text-green-600">TECH</span>
      </span>
    </Link>
  );
}
