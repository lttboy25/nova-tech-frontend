import { useEffect, useState } from 'react';

// Ảnh minh hoạ (placeholder) cho sản phẩm – nét mảnh + mảng xanh nhạt, theo quy ước thiết kế
const S = { stroke: '#9CA3AF', strokeWidth: 2.5, fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' };

const SHAPES = {
  laptop: (
    <>
      <rect x="46" y="60" width="108" height="72" rx="8" fill="#fff" {...S} />
      <path d="M58 78h40M58 90h60M58 102h46" {...S} />
      <path d="M30 144l16-12h108l16 12H30Z" fill="#fff" {...S} />
    </>
  ),
  mouse: (
    <>
      <rect x="76" y="48" width="48" height="104" rx="24" fill="#fff" {...S} />
      <path d="M100 48v36M76 84h48" {...S} />
    </>
  ),
  keyboard: (
    <>
      <rect x="30" y="76" width="140" height="56" rx="8" fill="#fff" {...S} />
      <path d="M46 94h12M70 94h12M94 94h12M118 94h12M142 94h12M54 114h92" {...S} />
    </>
  ),
  headphones: (
    <>
      <path d="M58 112V100a42 42 0 0 1 84 0v12" {...S} />
      <rect x="48" y="104" width="22" height="42" rx="10" fill="#fff" {...S} />
      <rect x="130" y="104" width="22" height="42" rx="10" fill="#fff" {...S} />
    </>
  ),
  ssd: (
    <>
      <rect x="42" y="62" width="116" height="76" rx="10" fill="#fff" {...S} />
      <rect x="58" y="78" width="40" height="22" rx="4" {...S} />
      <circle cx="136" cy="120" r="5" {...S} />
    </>
  ),
  monitor: (
    <>
      <rect x="36" y="54" width="128" height="84" rx="6" fill="#fff" {...S} />
      <path d="M100 138v16M76 156h48" {...S} />
    </>
  ),
  gpu: (
    <>
      <rect x="30" y="70" width="140" height="62" rx="8" fill="#fff" {...S} />
      <circle cx="72" cy="101" r="17" {...S} />
      <circle cx="128" cy="101" r="17" {...S} />
      <path d="M44 132v10M60 132v10" {...S} />
    </>
  ),
};

const strip = (s = '') => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').toLowerCase();

// Đoán hình minh hoạ theo danh mục / tên sản phẩm khi chưa có ảnh thật
const KIND_RULES = [
  [/laptop|macbook/, 'laptop'],
  [/man hinh|monitor/, 'monitor'],
  [/chuot|mouse/, 'mouse'],
  [/ban phim|keyboard/, 'keyboard'],
  [/tai nghe|headphone|airpods/, 'headphones'],
  [/ssd|o cung|hdd|nvme/, 'ssd'],
  [/vga|card do hoa|gpu|geforce|radeon|rtx/, 'gpu'],
];
export function guessKind(category, name) {
  const text = strip(`${category} ${name}`);
  return KIND_RULES.find(([re]) => re.test(text))?.[1] ?? 'laptop';
}

// <ProductImage src={url} alt category name />  -> ảnh thật (lỗi/không có thì hiện hình minh hoạ)
// <ProductImage kind="laptop" />                -> hình minh hoạ cố định (dùng ở Hero, đơn hàng...)
export default function ProductImage({ src, alt = '', kind, category = '', name = '', className = '' }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);

  const showImg = !!src && !failed;
  return (
    <div className={`flex aspect-square items-center justify-center overflow-hidden rounded-xl bg-gray-50 ${className}`}>
      {showImg ? (
        <img src={src} alt={alt} loading="lazy" onError={() => setFailed(true)} className="h-full w-full object-contain" />
      ) : (
        <svg viewBox="0 0 200 200" className="h-full w-full" aria-hidden="true">
          <circle cx="100" cy="100" r="58" fill="#DCFCE7" />
          {SHAPES[kind || guessKind(category, name)] || SHAPES.laptop}
        </svg>
      )}
    </div>
  );
}
