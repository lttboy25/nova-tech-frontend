# NHẮC NHỞ: Tracker phía Frontend (làm sau)

File này liệt kê những chỗ **chưa có trong FE** nên chưa gắn được `track(...)`.
Khi làm xong từng phần, quay lại đây tick `[x]` và gắn tracker theo hướng dẫn.

---

## 0. Việc đã chắc chắn phải làm trước (dù chưa có trang nào)

- [ ] Tạo file `src/utils/tracker.js` (bản đã chỉnh cho dự án này, KHÔNG dùng bản mẫu gốc):

```js
// src/utils/tracker.js
import { API_URL } from '../config/env';       // đã gồm /api
import { getAccessToken } from './token';      // token lưu ở khóa nt_access_token (local hoặc session)

const API = `${API_URL}/tracking/events`;
let queue = [];

function getVisitorId() {
  let id = localStorage.getItem('visitorId');
  if (!id) { id = crypto.randomUUID(); localStorage.setItem('visitorId', id); }
  return id;
}

export function track(type, { productId = null, query = null } = {}) {
  queue.push({ type, visitorId: getVisitorId(), productId, query });
  if (queue.length >= 10) flush();
}

export function flush() {
  if (!queue.length) return;
  const batch = queue.splice(0, 20);
  const token = getAccessToken();
  fetch(API, {
    method: 'POST',
    keepalive: true,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: JSON.stringify(batch),
  }).catch(() => {});
}

setInterval(flush, 5000);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') flush();
});
```

Lưu ý: không dùng `localStorage.getItem('accessToken')` như bản mẫu, vì FE này lưu token ở `nt_access_token`.

- [ ] `SEARCH`: gắn vào `src/components/Header.jsx`, hàm `handleSearch` (làm được ngay, không phụ thuộc trang nào):

```jsx
import { track } from '../utils/tracker';

const handleSearch = (e) => {
  e.preventDefault();
  const q = keyword.trim();
  if (q) {
    track('SEARCH', { query: q });
    navigate(`/search?q=${encodeURIComponent(q)}`);
  }
};
```

---

## 1. VIEW_PRODUCT: chưa có trang chi tiết sản phẩm

**Hiện trạng:** route `/products/:id` chưa có trong `src/routes/AppRoutes.jsx`.
Bấm vào thẻ sản phẩm hoặc nút "Xem chi tiết" của AI advisor đều rơi vào `PlaceholderPage`
(vì có `<Route path="*" ...>`). Nên KHÔNG có chuyện "tự được ghi nhận".

**Cần làm khi tạo `ProductDetailPage`:**

- [ ] Tạo `src/pages/ProductDetailPage.jsx` và thêm route `/products/:id` trong `AppRoutes.jsx` (đặt trong nhóm `MainLayout`).
- [ ] Trong trang đó thêm:

```jsx
import { useParams } from 'react-router-dom';
import { track } from '../utils/tracker';

const { id } = useParams();
useEffect(() => { if (id) track('VIEW_PRODUCT', { productId: id }); }, [id]);
```

- [ ] Nếu trước đó đã dùng cách tạm (mục bên dưới) thì **XÓA cách tạm** để không đếm đôi.

**Cách tạm (nếu muốn có dữ liệu trước khi có trang chi tiết):**

- [ ] `src/components/ProductCard.jsx`, dòng ~10, thêm `onClick` cho `<Link>`:
  `<Link to={`/products/${id}`} onClick={() => track('VIEW_PRODUCT', { productId: id })} className="block">`
- [ ] `src/ai-advisor/AiAdvisorPage.jsx`, dòng ~134, sửa `onView`:
  `onView={(x) => { track('VIEW_PRODUCT', { productId: x.id }); window.open(`/products/${x.id}`, '_blank'); }}`

**Nhớ:** React StrictMode (đang bật trong `src/main.jsx`) làm `useEffect` chạy 2 lần ở chế độ dev,
nên khi dev mỗi lượt xem bị đếm đôi. Bản build production không bị.

---

## 2. ADD_TO_CART: chưa có nút nào gọi API giỏ hàng

**Hiện trạng:**
- `addProductToCart` trong `src/service/cartService.js` đã viết nhưng **chưa ai gọi**.
- Nút giỏ hàng ở `src/components/ProductCard.jsx` (dòng ~31) chưa có `onClick` (đang có TODO).
- Nút "Thêm vào giỏ" ở AI advisor (`AiAdvisorPage.jsx`, dòng ~135) mới chỉ `console.log`.

**Cần làm:**

- [ ] Nối các nút trên với `addProductToCart(productId)`.
- [ ] Gắn `track` SAU KHI API thành công (không gắn nếu lỗi):

```jsx
import { addProductToCart } from '../service/cartService';
import { track } from '../utils/tracker';

const handleAdd = async (productId) => {
  await addProductToCart(productId);
  track('ADD_TO_CART', { productId });
};
```

- [ ] AI advisor: `onAdd={(x) => handleAdd(x.id)}`
- [ ] `ProductCard.jsx` (nút giỏ hàng): `onClick={() => handleAdd(id)}`
- [ ] Cân nhắc cập nhật `cartCount` ở `Header.jsx` (đang `const cartCount = 0; // TODO`).

---

## 3. Trang kết quả tìm kiếm `/search`

**Hiện trạng:** `Header.jsx` điều hướng tới `/search?q=...` nhưng route này chưa có
(rơi vào `PlaceholderPage`). Việc ghi `SEARCH` vẫn chạy được vì gắn ở `Header`.

- [ ] Khi tạo trang `/search`, KHÔNG gắn thêm `track('SEARCH')` trong trang đó
      (sẽ đếm đôi với `Header`). Nếu sau này có ô tìm kiếm ở nơi khác, mới gắn ở nơi đó.

---

## 4. Việc kiểm tra phía Backend liên quan đến FE

- [ ] `POST /tracking/events` phải cho phép khách chưa đăng nhập (`permitAll`), vì `visitorId` sinh ra cho khách vãng lai.
- [ ] Token hết hạn mà vẫn gửi lên endpoint public có thể bị Spring Security trả 401
      (comment trong `src/service/api.js` đã cảnh báo). Cách xử lý: BE bỏ qua token lỗi ở endpoint này,
      hoặc FE không gửi header `Authorization` cho `tracking/events`.
- [ ] CORS: cho phép origin của FE gọi `POST /tracking/events` (kèm header `Authorization`, `Content-Type`).
- [ ] Mongo: `UserEvent` có `@Document(collection = "user_events")` (BE đang đọc đúng tên collection này).

---

## 5. Bảng tổng hợp nhanh

| Sự kiện | Gắn ở đâu | Trạng thái | Điều kiện để làm |
|---|---|---|---|
| `SEARCH` | `components/Header.jsx` → `handleSearch` | Làm được ngay | Có `tracker.js` |
| `VIEW_PRODUCT` | `pages/ProductDetailPage.jsx` (`useEffect`) | Chờ | Tạo trang + route `/products/:id` |
| `VIEW_PRODUCT` (tạm) | `components/ProductCard.jsx`, `AiAdvisorPage.jsx` (`onView`) | Tùy chọn | Xóa khi có trang chi tiết |
| `ADD_TO_CART` | `ProductCard.jsx`, `AiAdvisorPage.jsx` (`onAdd`) | Chờ | Nối nút với `addProductToCart` |

## 6. Kiểm tra khi làm xong

- [ ] Mở tab Network: sau ~5 giây hoặc khi đóng tab, thấy `POST /tracking/events` trả 200.
- [ ] Kiểm tra collection `user_events` trên Atlas có bản ghi đúng `type`, `productId`/`query`, `visitorId`.
- [ ] Thử cả 2 trường hợp: chưa đăng nhập và đã đăng nhập (`userId` có giá trị).
