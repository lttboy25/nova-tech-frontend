# Gắn trang Tư vấn AI vào dự án NOVATECH có sẵn

1. Copy cả thư mục `ai-advisor/` vào `src/` của dự án.
2. Mở file router (App.jsx / routes.jsx / main.jsx) – tìm route `/ai-advisor`
   đang render trang "Trang đang được xây dựng" và đổi thành:

       import AiAdvisorPage from './ai-advisor/AiAdvisorPage';
       <Route path="/ai-advisor" element={<AiAdvisorPage />} />

3. `npm i lucide-react` (nếu dự án chưa có).
4. Thêm Inter font nếu dự án chưa có (đã có trong ảnh bạn gửi thì bỏ qua).
5. Proxy: thêm vào vite.config.js của dự án
       server: { proxy: { '/api': { target: 'http://localhost:8080', changeOrigin: true,
                 rewrite: p => p.replace(/^\/api/, '') } } }
   (hoặc đặt VITE_API_BASE=http://localhost:8080 nếu backend đã bật CORS)
