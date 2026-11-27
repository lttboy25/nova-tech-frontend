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

// ===== Thông báo tiếng Việt theo ErrorCode.code của BE (ErrorCode.java) =====
// BE trả message tiếng Anh nên FE ánh xạ theo mã số. Thêm mã mới ở BE thì thêm một dòng ở đây.
export const ERROR_MESSAGES = {
  // Auth / JWT
  1001: 'Bạn chưa đăng nhập hoặc phiên đã hết hạn. Vui lòng đăng nhập lại.',
  1002: 'Bạn không có quyền thực hiện thao tác này.',
  1003: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
  1004: 'Phiên đăng nhập đã bị thu hồi. Vui lòng đăng nhập lại.',
  1005: 'Email hoặc mật khẩu không chính xác.',
  OTP_TOO_SOON: 'Bạn vừa yêu cầu mã OTP. Vui lòng chờ một lát rồi thử lại.', // BE đang trùng mã 1005 (HTTP 429)
  1006: 'Thiếu thông tin phiên đăng nhập.',
  // User
  // Cố ý KHÔNG nói rõ email hay số điện thoại bị trùng, để không lộ thông tin người đã đăng ký
  1101: 'Thông tin tài khoản đã có người đăng ký. Vui lòng sử dụng thông tin khác.',
  1102: 'Tài khoản không tồn tại.',
  1103: 'Mật khẩu hiện tại không đúng.',
  1104: 'Tài khoản đã bị khóa.',
  1105: 'Bạn không thể thay đổi trạng thái tài khoản của chính mình.',
  // OTP / Email
  1201: 'Mã OTP không hợp lệ hoặc đã hết hạn.',
  1202: 'Mã OTP không đúng.',
  1203: 'Không gửi được email. Vui lòng thử lại sau.',
  1204: 'Vui lòng nhập mã OTP.',
  // Danh mục
  1301: 'Không tìm thấy danh mục.',
  1302: 'Danh mục đã tồn tại.',
  1303: 'Danh mục vẫn còn sản phẩm liên quan.',
  1304: 'Danh mục đang ngừng hoạt động, không thể thêm sản phẩm.',
  1305: 'Tên danh mục đã tồn tại.',
  // Thương hiệu
  1401: 'Không tìm thấy thương hiệu.',
  1402: 'Thương hiệu đã tồn tại.',
  1403: 'Thương hiệu vẫn còn sản phẩm liên quan.',
  1404: 'Thương hiệu đã ở trạng thái này.',
  1405: 'Thương hiệu đang ngừng hoạt động, không thể thêm sản phẩm.',
  // Sản phẩm / ảnh
  1501: 'Không tìm thấy sản phẩm.',
  1502: 'Sản phẩm đã tồn tại.',
  1503: 'Sản phẩm không còn khả dụng.',
  1504: 'Số lượng vượt quá tồn kho.',
  1505: 'Khoảng giá không hợp lệ.',
  1506: 'Không tìm thấy ảnh sản phẩm.',
  1507: 'Đã vượt quá số lượng ảnh tối đa.',
  1508: 'Chỉ chấp nhận ảnh JPEG, PNG hoặc WEBP.',
  1509: 'Ảnh vượt quá giới hạn 5MB.',
  1510: 'Tải ảnh lên thất bại.',
  1511: 'Sản phẩm chưa bị xóa nên không cần khôi phục.',
  // Giỏ hàng
  1601: 'Không tìm thấy sản phẩm trong giỏ hàng.',
  1602: 'Số lượng phải lớn hơn 0.',
  1603: 'Vui lòng chọn ít nhất một sản phẩm.',
  1604: 'Không tìm thấy giỏ hàng.',
  // Đơn hàng
  1701: 'Không tìm thấy đơn hàng.',
  1702: 'Bạn không có quyền truy cập đơn hàng này.',
  1703: 'Đơn hàng không thể cập nhật ở trạng thái hiện tại.',
  // Thanh toán
  1801: 'Không tìm thấy thanh toán.',
  1802: 'Đơn hàng đã có thanh toán.',
  1803: 'Thanh toán đã được xử lý.',
  1804: 'Thanh toán thất bại.',
  1805: 'Không tìm thấy biên lai cho thanh toán này.',
  1806: 'Đơn hàng đã bị hủy, không thể thanh toán.',
  1807: 'Thanh toán tiền mặt do quản lý xác nhận khi giao hàng, không xử lý trực tuyến.',
  // Validation
  1900: 'Dữ liệu nhập không hợp lệ.',
  1901: 'Trường sắp xếp không hợp lệ.',
  1902: 'Trang phải từ 0 trở lên và kích thước từ 1 đến 100.',
  1903: 'Ngày bắt đầu không được sau ngày kết thúc.',
  1904: 'Khoảng giá không hợp lệ.',
  1905: 'Vui lòng nhập lý do.',
  1906: 'Trạng thái không hợp lệ.',
  1907: 'Vui lòng nhập tên.',
  1908: 'Tên phải từ 2 đến 100 ký tự.',
  1909: 'Vui lòng nhập email.',
  1910: 'Email không hợp lệ.',
  1911: 'Email tối đa 255 ký tự.',
  1912: 'Vui lòng nhập số điện thoại.',
  1914: 'Vui lòng nhập mật khẩu.',
  1915: 'Mật khẩu phải có ít nhất 6 ký tự.',
  1916: 'Mật khẩu phải có chữ hoa, chữ thường, số và ký tự đặc biệt (không dùng chữ có dấu).',
  1917: 'Vui lòng chọn vai trò.',
  1925: 'Đường dẫn ảnh phải bắt đầu bằng http:// hoặc https://.',
  1928: 'Vui lòng nhập họ và tên.',
  1929: 'Họ và tên phải từ 2 đến 100 ký tự.',
  1930: 'Họ và tên chứa ký tự không hợp lệ.',
  1931: 'Địa chỉ tối đa 255 ký tự.',
  1932: 'Mật khẩu phải từ 8 đến 64 ký tự.',
  1933: 'Mã OTP tối đa 6 ký tự.',
  1934: 'Email phải là địa chỉ @gmail.com.',
  1935: 'Đường dẫn ảnh không hợp lệ.',
  1936: 'Thiếu mã định danh ảnh (publicId).',
  1937: 'Số điện thoại không hợp lệ.',
  1938: 'Tên danh mục phải từ 3 đến 300 ký tự.',
  1939: 'Tên danh mục chứa ký tự không hợp lệ.',
  1940: 'Vui lòng chọn trạng thái danh mục.',
  1941: 'Mô tả danh mục tối đa 1000 từ.',
  // Vận chuyển
  2001: 'Không tìm thấy thông tin vận chuyển.',
  2002: 'Đơn hàng đã có thông tin vận chuyển.',
  2003: 'Vận chuyển không thể cập nhật ở trạng thái hiện tại.',
  2004: 'Chuyển trạng thái vận chuyển không hợp lệ.',
  2005: 'Đơn hàng đã bị hủy, không thể cập nhật vận chuyển.',
  2006: 'Ngày giao hàng thực tế không hợp lệ.',
  // Khác
  2101: 'Không tìm thấy nhật ký.',
  2201: 'Đơn nháp không tồn tại hoặc đã được xử lý.',
  2202: 'Giá đã thay đổi kể từ khi tạo đơn nháp, vui lòng tạo lại.',
  2203: 'Bạn gửi yêu cầu AI quá nhanh, vui lòng chậm lại.',
  9999: 'Hệ thống đang gặp sự cố. Vui lòng thử lại sau.',
};

// Mã lỗi validation -> tên ô nhập tương ứng (để hiện lỗi ngay dưới ô thay vì banner chung)
export const ERROR_FIELD = {
  1909: 'email', 1910: 'email', 1911: 'email', 1934: 'email',
  1912: 'phone', 1937: 'phone',
  1914: 'password', 1915: 'password', 1916: 'password', 1932: 'password',
  1928: 'fullName', 1929: 'fullName', 1930: 'fullName',
  1931: 'address',
  1204: 'otp', 1933: 'otp',
};

const GENERIC_ERROR = 'Đã có lỗi xảy ra. Vui lòng thử lại.';
const SERVER_ERROR = 'Hệ thống đang gặp sự cố. Vui lòng thử lại sau.';

// Ưu tiên: bảng theo mã -> khóa validation -> 5xx -> message của BE nếu đã là tiếng Việt -> câu chung.
// (message tiếng Anh không bao giờ lọt ra giao diện)
export function localize(code, httpStatus, message) {
  const key = code === 1005 && httpStatus === 429 ? 'OTP_TOO_SOON' : code;
  if (ERROR_MESSAGES[key]) return ERROR_MESSAGES[key];
  if (VALIDATION_MESSAGES[message]) return VALIDATION_MESSAGES[message];
  if (httpStatus >= 500) return SERVER_ERROR;
  if (typeof message === 'string' && /[^\x00-\x7F]/.test(message)) return message; // đã có dấu tiếng Việt
  return GENERIC_ERROR;
}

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
      field: null,
      fieldErrors: {},
    };
  }
  const data = err.response.data || {};
  const httpStatus = err.response.status;
  const code = err.apiCode ?? data.status ?? null;
  return {
    code,
    httpStatus,
    network: false,
    message: localize(code, httpStatus, data.message),
    field: ERROR_FIELD[code] ?? null, // ô nhập liên quan, vd 1916 -> 'password'
    fieldErrors: extractFieldErrors(data.errors),
  };
}