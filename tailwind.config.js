/** @type {import('tailwindcss').Config} */
// Bảng màu green / gray / amber / red / sky / violet của Tailwind mặc định
// đã trùng đúng mã hex trong bộ thiết kế (green-600 #16A34A, gray-200 #E5E7EB...).
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      maxWidth: {
        container: '1280px',
      },
      boxShadow: {
        card: '0 1px 2px rgba(16, 24, 40, 0.06)',
        pop: '0 12px 32px rgba(16, 24, 40, 0.08)',
      },
    },
  },
  plugins: [],
};
