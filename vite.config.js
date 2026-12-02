import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

import https from 'node:https';

// Mặc định gọi backend chạy trên máy. Muốn dùng ngrok thì chạy `npm run dev:ngrok`
// (đọc VITE_PROXY_TARGET trong file .env.ngrok) hoặc đặt VITE_PROXY_TARGET trong .env.local.
const LOCAL_TARGET = 'http://localhost:3636';

const ngrokAgent = new https.Agent({
  keepAlive: true,   // tái sử dụng kết nối TLS
  maxSockets: 5,     // tối đa 5 kết nối cùng lúc, request thừa sẽ xếp hàng
});

const stripApiOrigin = {
  name: 'strip-api-origin',
  configureServer(server) {
    server.middlewares.use((req, _res, next) => {
      if (req.url?.startsWith('/api')) {
        delete req.headers.origin;
      }
      next();
    });
  },
};

export default defineConfig(({ mode }) => {
  // '' = đọc mọi biến trong .env, .env.local, .env.[mode], .env.[mode].local
  const env = loadEnv(mode, process.cwd(), '');
  const target = env.VITE_PROXY_TARGET || LOCAL_TARGET;
  const isHttps = target.startsWith('https://');
  const isNgrok = target.includes('ngrok');

  console.log(`[vite] mode=${mode}  /api -> ${target}`);

  return {
    plugins: [react(), stripApiOrigin],
    server: {
      proxy: {
        '/api': {
          target,
          changeOrigin: true,
          secure: isHttps,
          ...(isHttps && { agent: ngrokAgent }),
          ...(isNgrok && { headers: { 'ngrok-skip-browser-warning': 'true' } }),
        },
      },
    },
  };
});