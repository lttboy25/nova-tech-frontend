import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  //API local http://localhost:3636
  server: {
    proxy: {
      '/api': {
        target: 'https://gluten-timing-stupor.ngrok-free.dev',
        changeOrigin: true,
        secure: true,
        headers: { 'ngrok-skip-browser-warning': 'true' },
        configure: (proxy) => {
          proxy.on('proxyReq', (proxyReq) => {
            proxyReq.removeHeader('origin');
          });
        },
      },
    },
  },
});
