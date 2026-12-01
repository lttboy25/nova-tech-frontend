// 'https://gluten-timing-stupor.ngrok-free.dev/api' \\'http://localhost:3636/api'
export const API_URL = '/api';

// Cloudinary (upload ảnh đại diện trực tiếp từ trình duyệt, dùng unsigned upload preset)
export const CLOUDINARY_CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || 'zybbgsda';
export const CLOUDINARY_UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || 'nova-fe';