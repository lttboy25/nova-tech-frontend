import { useEffect, useState } from 'react';
import { getInitials } from '../utils/format';

// Ảnh đại diện; chưa có ảnh (hoặc ảnh lỗi) thì hiện chữ cái đầu của tên.
// className quyết định kích thước/cỡ chữ, vd "h-9 w-9 text-sm"
export default function Avatar({ src, name = '', className = 'h-9 w-9 text-sm' }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);

  if (src && !failed) {
    return <img src={src} alt="" onError={() => setFailed(true)} className={`shrink-0 rounded-full object-cover ${className}`} />;
  }
  return (
    <span className={`flex shrink-0 items-center justify-center rounded-full bg-green-100 font-semibold text-green-700 ${className}`}>
      {getInitials(name)}
    </span>
  );
}