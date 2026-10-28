// Minh hoạ thiết bị nét mảnh cho cột trái trang xác thực
export default function AuthIllustration({ className = '' }) {
  const stroke = '#9CA3AF'; // gray-400
  return (
    <svg viewBox="0 0 460 290" fill="none" className={className} aria-hidden="true">
      <rect x="20" y="30" width="270" height="230" rx="28" fill="#DCFCE7" />
      {/* laptop */}
      <rect x="62" y="56" width="200" height="150" rx="10" fill="#fff" stroke={stroke} strokeWidth="2" />
      <rect x="76" y="70" width="172" height="122" rx="4" fill="#F9FAFB" stroke={stroke} strokeWidth="2" />
      <path d="M96 94h60M96 110h100M96 126h86M96 142h50" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
      <path d="M36 236 66 206h192l30 30H36Z" fill="#fff" stroke={stroke} strokeWidth="2" strokeLinejoin="round" />
      <path d="M140 222h44" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
      {/* tai nghe */}
      <path d="M330 118a58 58 0 0 1 116 0" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
      <rect x="318" y="110" width="26" height="54" rx="12" fill="#fff" stroke={stroke} strokeWidth="2" />
      <rect x="432" y="110" width="26" height="54" rx="12" fill="#fff" stroke={stroke} strokeWidth="2" />
      {/* chuột */}
      <rect x="350" y="150" width="62" height="92" rx="31" fill="#fff" stroke={stroke} strokeWidth="2" />
      <path d="M381 150v38M350 188h62" stroke={stroke} strokeWidth="2" />
      {/* bàn phím */}
      <rect x="196" y="248" width="170" height="32" rx="7" fill="#fff" stroke={stroke} strokeWidth="2" />
      <path d="M212 264h16M238 264h16M264 264h16M290 264h16M316 264h16" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
