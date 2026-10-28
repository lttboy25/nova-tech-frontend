import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Port 5173 trùng với CORS đã cấu hình trong SecurityConfig của BE
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, strictPort: true },
});
