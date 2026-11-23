// Khớp PASSWORD_PATTERN của BE: 8-64 ký tự, có chữ hoa, chữ thường, số và ký tự đặc biệt,
// và chỉ gồm ký tự ASCII (chữ CÓ DẤU như "ê", "ạ" sẽ bị BE từ chối).
export const PASSWORD_RULES = [
  { key: 'length', label: 'Từ 8 đến 64 ký tự', test: (p) => p.length >= 8 && p.length <= 64 },
  { key: 'upper', label: 'Có chữ hoa (A-Z)', test: (p) => /[A-Z]/.test(p) },
  { key: 'lower', label: 'Có chữ thường (a-z)', test: (p) => /[a-z]/.test(p) },
  { key: 'digit', label: 'Có số (0-9)', test: (p) => /\d/.test(p) },
  { key: 'special', label: 'Có ký tự đặc biệt (vd: @ # $ ! %)', test: (p) => /[!-/:-@[-`{-~]/.test(p) },
  { key: 'ascii', label: 'Không dùng chữ có dấu hoặc khoảng trắng', test: (p) => /^[\x21-\x7E]+$/.test(p) },
];

export const isPasswordValid = (p) => PASSWORD_RULES.every((r) => r.test(p));

// score 0..4 (thanh 4 mức): đạt 6/6 điều kiện = Mạnh
export function getPasswordStrength(p) {
  if (!p) return { score: 0, label: 'Chưa nhập' };
  const met = PASSWORD_RULES.filter((r) => r.test(p)).length;
  const score = Math.min(4, Math.max(1, met - 2));
  return { score, label: ['', 'Yếu', 'Trung bình', 'Khá', 'Mạnh'][score] };
}