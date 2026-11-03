export const formatPrice = (n) =>
  n !== null && n !== '' && Number.isFinite(Number(n)) ? Number(n).toLocaleString('vi-VN') + '₫' : 'Liên hệ';

export const discountPercent = (price, oldPrice) =>
  oldPrice && oldPrice > price ? Math.round((1 - price / oldPrice) * 100) : 0;

export const isNewProduct = (createdAt, days = 14) =>
  !!createdAt && Date.now() - new Date(createdAt).getTime() < days * 86_400_000;
