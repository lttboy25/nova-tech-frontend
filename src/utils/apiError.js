// BE trả lỗi dạng Response.error: { success: false, status, message, errors, timestamp }
export const ERROR_CODE = {
  INVALID_CREDENTIALS: 1005,
  USER_EXISTED: 1101,
  USER_NOT_EXISTED: 1102,
  INVALID_PASSWORD: 1103,
  USER_INACTIVE: 1104,
  OTP_INVALID: 1201,
  OTP_INCORRECT: 1202,
};

// Khóa message validation của BE (jakarta validation) -> tiếng Việt
export const VALIDATION_MESSAGES = {
  FULLNAME_REQUIRED: 'Vui lòng nhập họ và tên',
  FULLNAME_INVALID_LENGTH: 'Họ và tên phải từ 2 đến 100 ký tự',
  FULLNAME_INVALID: 'Họ và tên không hợp lệ',
  EMAIL_REQUIRED: 'Vui lòng nhập email',
  EMAIL_INVALID: 'Email không hợp lệ',
  EMAIL_MUST_BE_GMAIL: 'Email phải là địa chỉ @gmail.com',
  EMAIL_TOO_LONG: 'Email tối đa 255 ký tự',
  PHONE_REQUIRED: 'Vui lòng nhập số điện thoại',
  PHONE_INVALID: 'Số điện thoại không hợp lệ',
  ADDRESS_TOO_LONG: 'Địa chỉ tối đa 255 ký tự',
  PASSWORD_REQUIRED: 'Vui lòng nhập mật khẩu',
  PASSWORD_INVALID_LENGTH: 'Mật khẩu phải từ 8 đến 64 ký tự',
  PASSWORD_WEAK: 'Mật khẩu chưa đủ mạnh',
  OTP_BLANK: 'Vui lòng nhập mã OTP',
  OTP_INVALID: 'Mã OTP gồm 6 chữ số',
  TOKEN_REQUIRED: 'Phiên đăng nhập không hợp lệ',
};

export const translateMessage = (m) => (typeof m === 'string' ? VALIDATION_MESSAGES[m] ?? m : m);

// Chuẩn hóa `errors` của BE về { tenTruong: 'thông báo' }.
// Chấp nhận: { email: 'EMAIL_INVALID' } | [{ field, message }]
function extractFieldErrors(errors) {
  const out = {};
  if (!errors) return out;
  if (Array.isArray(errors)) {
    errors.forEach((e) => {
      if (e && typeof e === 'object' && e.field) out[e.field] = translateMessage(e.message ?? e.defaultMessage);
    });
  } else if (typeof errors === 'object') {
    Object.entries(errors).forEach(([k, v]) => {
      out[k] = translateMessage(Array.isArray(v) ? v[0] : v);
    });
  }
  return out;
}

export function parseApiError(err) {
  if (!err?.response) {
    return {
      code: null,
      httpStatus: null,
      network: true,
      message: 'Không thể kết nối máy chủ. Vui lòng thử lại sau.',
      fieldErrors: {},
    };
  }
  const data = err.response.data || {};
  return {
    code: err.apiCode ?? data.status ?? null,
    httpStatus: err.response.status,
    network: false,
    message: translateMessage(data.message) || 'Đã có lỗi xảy ra. Vui lòng thử lại.',
    fieldErrors: extractFieldErrors(data.errors),
  };
}