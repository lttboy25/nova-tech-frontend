// Đọc số tiền thành chữ tiếng Việt: 43600000 -> "Bốn mươi ba triệu sáu trăm nghìn đồng chẵn"
const DIGITS = ["không", "một", "hai", "ba", "bốn", "năm", "sáu", "bảy", "tám", "chín"];
const UNITS = ["", "nghìn", "triệu", "tỷ"];

// Đọc một nhóm 3 chữ số; full = true thì đọc đủ "không trăm", "lẻ"
function readTriple(n, full) {
  const tram = Math.floor(n / 100);
  const chuc = Math.floor((n % 100) / 10);
  const donVi = n % 10;
  const words = [];

  if (full || tram > 0) words.push(DIGITS[tram], "trăm");

  if (chuc === 0) {
    if (donVi > 0 && (full || tram > 0)) words.push("lẻ");
  } else if (chuc === 1) {
    words.push("mười");
  } else {
    words.push(DIGITS[chuc], "mươi");
  }

  if (donVi > 0) {
    if (donVi === 1 && chuc > 1) words.push("mốt");
    else if (donVi === 5 && chuc > 0) words.push("lăm");
    else if (donVi === 4 && chuc > 1) words.push("tư");
    else words.push(DIGITS[donVi]);
  }
  return words.join(" ");
}

export function numberToVietnameseWords(value) {
  let n = Math.round(Number(value) || 0);
  if (n === 0) return "Không đồng";

  const groups = [];
  while (n > 0) {
    groups.push(n % 1000);
    n = Math.floor(n / 1000);
  }

  const parts = [];
  for (let i = groups.length - 1; i >= 0; i--) {
    if (groups[i] === 0) continue;
    // Từ nhóm thứ 2 trở đi phải đọc đủ "không trăm ..."
    const text = readTriple(groups[i], i < groups.length - 1);
    parts.push(`${text} ${UNITS[i] ?? ""}`.trim());
  }

  const sentence = `${parts.join(" ")} đồng chẵn`;
  return sentence.charAt(0).toUpperCase() + sentence.slice(1);
}
