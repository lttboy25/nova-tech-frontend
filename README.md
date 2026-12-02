# NOVATECH – Frontend

Giao diện web của **NOVATECH**, website bán thiết bị máy tính (khu khách hàng, khu quản trị `/admin` và trợ lý AI tư vấn sản phẩm).
Đồ án môn Lập trình WWW (Java) – Nhóm 11 – Lớp DHKTPM19B.

| Thành phần | Repo |
|---|---|
| Backend (chứa `docker-compose.yml`, hướng dẫn cài đặt đầy đủ) | https://github.com/lttboy25/nova-tech-backend |
| Frontend (repo này) | https://github.com/lttboy25/nova-tech-fe |
| Bộ test API (Bruno) | https://github.com/lttboy25/nova-tech-be-testAPI |

> **Hướng dẫn cài đặt đầy đủ từ máy mới (Docker, MySQL, Redis, `.env`, dữ liệu mẫu, chạy backend) nằm ở [README của backend](https://github.com/lttboy25/nova-tech-backend#readme).** Frontend không chạy được nếu backend chưa chạy.

## Công nghệ

React 18, Vite 5, Tailwind CSS. Cần [Node.js 20 LTS](https://nodejs.org/).

## Chạy frontend

Bật backend trước (cổng `3636`, xem README backend), sau đó:

```bash
git clone https://github.com/lttboy25/nova-tech-fe.git
cd nova-tech-fe
npm install
npm run dev
```

Mở http://localhost:5173.

## Kết nối tới backend

Frontend gọi API qua proxy của Vite: mọi request `/api` được chuyển tới backend. Địa chỉ backend lấy từ biến `VITE_PROXY_TARGET`, có hai chế độ:

| Chế độ | Lệnh | Backend được gọi | Khi nào dùng |
|---|---|---|---|
| **Local** (mặc định) | `npm run dev` | `http://localhost:3636` | Backend chạy trên chính máy bạn, hoặc ngrok đang không truy cập được |
| **ngrok** | `npm run dev:ngrok` | domain ngrok trong `.env.ngrok` | Backend được mở ra internet qua ngrok (xem mục 8.2 README backend) |

Dòng đầu trong terminal của Vite cho biết đang gọi đâu, ví dụ `[vite] mode=development  /api -> http://localhost:3636`.

Để dùng chế độ ngrok, sửa `VITE_PROXY_TARGET` trong `.env.ngrok` thành domain ngrok của bạn:

```env
VITE_PROXY_TARGET=https://ten-cua-ban.ngrok-free.dev
```

### Khi không truy cập được ngrok thì quay về local

1. Bật backend trên máy (cổng 3636).
2. Trong terminal đang chạy frontend, bấm `Ctrl+C` rồi chạy lại `npm run dev`.
3. Kiểm tra dòng `[vite] ... /api -> http://localhost:3636` và thử đăng nhập.

Không cần sửa code. Phải dừng và chạy lại vì Vite chỉ đọc địa chỉ proxy lúc khởi động.

## Biến môi trường

| Biến | Mặc định | Ý nghĩa |
|---|---|---|
| `VITE_PROXY_TARGET` | `http://localhost:3636` | Địa chỉ backend mà proxy `/api` chuyển tới. Đặt trong `.env.ngrok` khi dùng `npm run dev:ngrok` |
| `VITE_API_BASE` | `/api` | Chỉ đặt khi gọi thẳng backend ở domain khác |
| `CLOUDINARY_CLOUD_NAME` | `zybbgsda` | Tên Cloudinary Cloud lưu ảnh, dùng khi upload hoặc truy xuất hình ảnh |
| `CLOUDINARY_UPLOAD_PRESET` | `nova-fe` | Upload Preset trên Cloudinary, quy định thiết lập và quyền upload ảnh từ frontend |

## Tài khoản demo

Xem mục "Tài khoản demo" trong [README backend](https://github.com/lttboy25/nova-tech-backend#readme). Hệ thống chỉ nhận email Gmail. Tài khoản Customer vào `/admin` sẽ bị chuyển về trang chủ, cần đăng nhập bằng Manager.

## Lỗi thường gặp

| Hiện tượng | Cách xử lý |
|---|---|
| Web gọi API báo lỗi 502, 504, trang cảnh báo của ngrok hoặc `ERR_NGROK_...` | Tunnel ngrok đã tắt, sai domain trong `.env.ngrok`, hoặc backend chưa chạy ở cổng 3636. Nếu không dùng được ngrok, chạy `npm run dev` để gọi backend local |
| Đã đổi `.env.ngrok` nhưng web vẫn gọi chỗ cũ | Dừng (`Ctrl+C`) và chạy lại `npm run dev` hoặc `npm run dev:ngrok` |
| Đăng nhập trả 400 hoặc báo email không hợp lệ | Hệ thống chỉ nhận email Gmail |
| `npm install` lỗi trên máy khác hệ điều hành | Xóa `node_modules` và `package-lock.json` rồi chạy lại |
| Các lỗi về Docker, MySQL, Redis, AI, email | Xem mục "Lỗi thường gặp" trong [README backend](https://github.com/lttboy25/nova-tech-backend#readme) |
