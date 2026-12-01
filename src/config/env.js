export const API_URL = import.meta.env.VITE_API_BASE || '/api';
// Cloudinary (upload ảnh đại diện trực tiếp từ trình duyệt, dùng unsigned upload preset)
export const CLOUDINARY_CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || 'zybbgsda';
export const CLOUDINARY_UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || 'nova-fe';