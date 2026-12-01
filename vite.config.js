import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

import https from 'node:https';

const ngrokAgent = new https.Agent({
  keepAlive: true,   // tái sử dụng kết nối TLS
  maxSockets: 5,     // tối đa 3 kết nối cùng lúc, request thừa sẽ xếp hàng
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

export default defineConfig({
  plugins: [react(), stripApiOrigin],
  //API local http://localhost:3636 https://gluten-timing-stupor.ngrok-free.dev
  server: {
    proxy: {
      '/api': {
        target: 'https://gluten-timing-stupor.ngrok-free.dev',
        changeOrigin: true,
        secure: true,
        agent: ngrokAgent,
        headers: { 'ngrok-skip-browser-warning': 'true' },
      },
    },
  },
});
