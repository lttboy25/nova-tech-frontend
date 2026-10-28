export const PASSWORD_RULES = [
  { key: 'length', label: 'Ít nhất 8 ký tự', test: (p) => p.length >= 8 },
  { key: 'upper', label: 'Có chữ hoa', test: (p) => /[A-Z]/.test(p) },
  { key: 'digit', label: 'Có số', test: (p) => /\d/.test(p) },
];

export const isPasswordValid = (p) => PASSWORD_RULES.every((r) => r.test(p));

// score 0..4 (thanh 4 mức) – điều kiện thứ 4 là có ký tự đặc biệt
export function getPasswordStrength(p) {
  if (!p) return { score: 0, label: 'Chưa nhập' };
  const met = PASSWORD_RULES.filter((r) => r.test(p)).length + (/[^A-Za-z0-9]/.test(p) ? 1 : 0);
  const score = Math.max(1, met);
  return { score, label: ['', 'Yếu', 'Trung bình', 'Khá', 'Mạnh'][score] };
}
