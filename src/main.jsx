import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles/index.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);

// Ẩn splash screen (định nghĩa trong index.html) sau khi app đã mount.
// Giữ tối thiểu SPLASH_MIN_MS để animation không bị "chớp" khi tải quá nhanh.
const SPLASH_MIN_MS = 900;
const splash = document.getElementById('splash');
if (splash) {
  const elapsed = performance.now();
  setTimeout(() => {
    splash.classList.add('splash-hide');
    splash.addEventListener('transitionend', () => splash.remove(), { once: true });
  }, Math.max(0, SPLASH_MIN_MS - elapsed));
}
