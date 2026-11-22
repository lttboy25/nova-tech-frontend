// Tiến trình "đăng ký -> nhập OTP".
//  - email + thời điểm gửi OTP lưu sessionStorage: tải lại trang /register/verify vẫn còn email và đồng hồ đếm đúng
//  - MẬT KHẨU chỉ nằm trong RAM (biến module), KHÔNG ghi xuống storage.
//    Dùng để: gửi lại OTP và tự đăng nhập sau khi xác thực. Tải lại trang thì mất -> người dùng đăng nhập thủ công.
const KEY = 'nt_register_flow';

let pending = null; // { fullName, email, phone, address, password }

export function saveRegisterFlow(payload) {
  pending = payload;
  sessionStorage.setItem(KEY, JSON.stringify({ email: payload.email, sentAt: Date.now() }));
}

export function loadRegisterFlow() {
  try {
    const v = JSON.parse(sessionStorage.getItem(KEY));
    return v?.email && v?.sentAt ? v : null;
  } catch {
    return null;
  }
}

export const getPendingRegistration = () => pending;

export function clearRegisterFlow() {
  pending = null;
  sessionStorage.removeItem(KEY);
}