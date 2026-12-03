import { useEffect, useState } from 'react';
import { getTopProducts } from '../service/productApi';

/**
 * Lấy danh sách sản phẩm được quan tâm nhất từ dữ liệu user tracking (điểm: xem 1, thêm giỏ 3, mua 5).
 * categoryId: chỉ lấy trong danh mục đó (trang /products?category=...).
 * Lỗi -> trả danh sách rỗng (khối đề xuất chỉ ẩn đi, không hiện lỗi cho khách).
 */
export default function useMostViewed({ days = 30, limit = 4, categoryId = '', enabled = true } = {}) {
  const [state, setState] = useState({ loading: enabled, items: [] });
  useEffect(() => {
    if (!enabled) { setState({ loading: false, items: [] }); return undefined; }
    let cancelled = false;
    setState((s) => ({ ...s, loading: true }));
    getTopProducts({ days, limit, categoryId: categoryId || undefined })
      .catch(() => [])
      .then((items) => !cancelled && setState({ loading: false, items: items.slice(0, limit) }));
    return () => { cancelled = true; };
  }, [days, limit, categoryId, enabled]);
  return state;
}
