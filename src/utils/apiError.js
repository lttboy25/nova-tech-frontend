// BE trả lỗi dạng { status: <ErrorCode>, message: "..." } (xem GlobalExceptionHandler)
export const ERROR_CODE = {
  INVALID_CREDENTIALS: 1005,
  USER_EXISTED: 1101,
  USER_NOT_EXISTED: 1102,
  INVALID_PASSWORD: 1103,
  USER_INACTIVE: 1104,
  OTP_INVALID: 1201,
  OTP_INCORRECT: 1202,
};

export function parseApiError(err) {
  if (!err?.response) {
    return {
      code: null,
      httpStatus: null,
      network: true,
      message: 'Không thể kết nối máy chủ. Vui lòng thử lại sau.',
    };
  }
  const data = err.response.data || {};
  return {
    code: err.apiCode ?? data.status ?? null,
    httpStatus: err.response.status,
    network: false,
    message: data.message || 'Đã có lỗi xảy ra. Vui lòng thử lại.',
  };
}
