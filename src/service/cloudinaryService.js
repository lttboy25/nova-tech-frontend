import axios from 'axios';
import { CLOUDINARY_CLOUD_NAME, CLOUDINARY_UPLOAD_PRESET } from '../config/env';

// Dùng axios thuần (KHÔNG dùng instance `api`) để không gắn nhầm Bearer token của hệ thống lên Cloudinary.
export const CLOUDINARY_ENABLED = !!(CLOUDINARY_CLOUD_NAME && CLOUDINARY_UPLOAD_PRESET);

// Upload ảnh lên Cloudinary (unsigned) -> { url, path, publicId }
//  url      – URL đầy đủ, dùng để hiển thị/xem trước
//  path     – đường dẫn TƯƠNG ĐỐI "image/upload/v.../avatars/xxx.jpg" -> gửi BE vào field `avatar`
//             (CloudinaryUtil.addPrefix của BE từ chối URL bắt đầu bằng "http", tự ghép https://res.cloudinary.com/<cloud>/)
//  publicId – "avatars/xxx" -> field `publicId` của PUT /users/update
export async function uploadImage(file, folder = 'avatars') {
  if (!CLOUDINARY_ENABLED) {
    throw new Error('Chưa cấu hình Cloudinary (VITE_CLOUDINARY_CLOUD_NAME / VITE_CLOUDINARY_UPLOAD_PRESET).');
  }
  const body = new FormData();
  body.append('file', file);
  body.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);
  if (folder) body.append('folder', folder);

  try {
    const { data } = await axios.post(
      `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`,
      body
    );
    const i = data.secure_url.indexOf('/image/upload/');
    if (i < 0) throw new Error('Cloudinary trả về URL không đúng định dạng.');
    return { url: data.secure_url, path: data.secure_url.slice(i + 1), publicId: data.public_id };
  } catch (err) {
    throw new Error(err.response?.data?.error?.message || err.message || 'Không tải được ảnh lên. Vui lòng thử lại.');
  }
}