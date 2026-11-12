// Tiến trình "quên mật khẩu" lưu ở sessionStorage để:
//  - tải lại trang /reset-password (hoặc quay lại từ app mail trên điện thoại) không mất email
//  - đồng hồ hết hạn OTP / chờ gửi lại tính theo thời điểm gửi thật, không bị reset về đầu
const KEY = 'nt_reset_flow';

// Hằng số khớp BE (AuthenticationServiceImpl)
export const OTP_TTL_SECONDS = 5 * 60;
export const RESEND_COOLDOWN_SECONDS = 60;

export function saveResetFlow(email) {
  sessionStorage.setItem(KEY, JSON.stringify({ email, sentAt: Date.now() }));
}

export function loadResetFlow() {
  try {
    const v = JSON.parse(sessionStorage.getItem(KEY));
    return v?.email && v?.sentAt ? v : null;
  } catch {
    return null;
  }
}

export const clearResetFlow = () => sessionStorage.removeItem(KEY);

// Số giây còn lại của một khoảng `total` tính từ `sentAt`
export const secondsLeft = (sentAt, total) =>
  Math.max(0, total - Math.floor((Date.now() - sentAt) / 1000));
