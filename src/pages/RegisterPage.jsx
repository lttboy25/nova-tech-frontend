import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Button from '../components/Button';
import TextField from '../components/TextField';
import AlertBanner from '../components/AlertBanner';
import PasswordStrength from '../components/PasswordStrength';
import { useToast } from '../context/ToastContext';
import * as authService from '../service/authService';
import { ERROR_CODE, parseApiError } from '../utils/apiError';
import { GMAIL_REGEX, maskEmail, PHONE_REGEX } from '../utils/format';
import { isPasswordValid } from '../utils/password';
import { saveRegisterFlow } from '../utils/registerFlow';

const INITIAL = { fullName: '', email: '', phone: '', address: '', password: '', confirm: '', agree: false };
const FORM_FIELDS = ['fullName', 'email', 'phone', 'address', 'password'];

// Đăng ký 2 bước: (1) trang này gọi POST /auth/register -> BE gửi OTP về email,
// (2) /register/verify nhập OTP để tạo tài khoản.
export default function RegisterPage() {
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ ...INITIAL, email: location.state?.email || '' });
  const [errors, setErrors] = useState({});
  const [banner, setBanner] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, type, value, checked } = e.target;
    setForm((f) => ({ ...f, [name]: type === 'checkbox' ? checked : value }));
    setErrors((errs) => ({ ...errs, [name]: undefined }));
    setBanner('');
  };

  const validate = () => {
    const errs = {};
    const name = form.fullName.trim();
    if (!name) errs.fullName = 'Vui lòng nhập họ và tên';
    else if (name.length < 2 || name.length > 100) errs.fullName = 'Họ và tên phải từ 2 đến 100 ký tự';

    const email = form.email.trim().toLowerCase();
    if (!email) errs.email = 'Vui lòng nhập email';
    else if (!GMAIL_REGEX.test(email)) errs.email = 'Email phải là địa chỉ @gmail.com';

    if (!form.phone.trim()) errs.phone = 'Vui lòng nhập số điện thoại';
    else if (!PHONE_REGEX.test(form.phone.replace(/\s/g, ''))) errs.phone = 'Số điện thoại không hợp lệ';

    if (form.address.length > 255) errs.address = 'Địa chỉ tối đa 255 ký tự';

    if (!form.password) errs.password = 'Vui lòng nhập mật khẩu';
    else if (!isPasswordValid(form.password)) errs.password = 'Mật khẩu chưa đáp ứng yêu cầu bên dưới';
    else if (form.password.length > 64) errs.password = 'Mật khẩu tối đa 64 ký tự';

    if (!form.confirm) errs.confirm = 'Vui lòng nhập lại mật khẩu';
    else if (form.confirm !== form.password) errs.confirm = 'Mật khẩu nhập lại không khớp';
    if (!form.agree) errs.agree = 'Vui lòng đồng ý Điều khoản & Chính sách bảo mật';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    const payload = {
      fullName: form.fullName.trim(),
      email: form.email.trim().toLowerCase(),
      phone: form.phone.replace(/\s/g, ''),
      address: form.address.trim(),
      password: form.password,
    };
    setSubmitting(true);
    setBanner('');

    try {
      await authService.register(payload);
    } catch (err) {
      const { code, httpStatus, message, network, field, fieldErrors } = parseApiError(err);
      const serverFieldErrors = Object.fromEntries(Object.entries(fieldErrors).filter(([k]) => FORM_FIELDS.includes(k)));

      if (code === ERROR_CODE.USER_EXISTED) setBanner(message); // banner chung, không chỉ rõ email hay SĐT bị trùng
      else if (field && FORM_FIELDS.includes(field)) setErrors({ [field]: message });
      else if (Object.keys(serverFieldErrors).length) setErrors(serverFieldErrors);
      else if (network || (httpStatus && httpStatus < 500)) setBanner(message);
      else setBanner('Đăng ký thất bại. Vui lòng thử lại.');
      setSubmitting(false);
      return;
    }

    // BE đã gửi OTP -> sang bước nhập mã
    saveRegisterFlow(payload);
    toast.success('Đã gửi mã xác nhận', `Vui lòng kiểm tra email ${maskEmail(payload.email)}`);
    navigate('/register/verify', { state: { email: payload.email } });
  };

  return (
    <div>
      <h1 className="text-[28px] font-semibold leading-9 text-gray-900">Tạo tài khoản</h1>
      <p className="mb-6 mt-2 text-base text-gray-600">Đăng ký để theo dõi đơn hàng và nhận tư vấn AI.</p>

      {banner && <AlertBanner type="error">{banner}</AlertBanner>}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <TextField id="fullName" name="fullName" label="Họ và tên" placeholder="Nguyễn Văn An" autoComplete="name"
          value={form.fullName} onChange={handleChange} error={errors.fullName} />
        <TextField id="email" name="email" type="email" label="Email (Gmail)" placeholder="ten@gmail.com" autoComplete="email"
          value={form.email} onChange={handleChange} error={errors.email} />
        <TextField id="phone" name="phone" type="tel" label="Số điện thoại" placeholder="0901 234 567" autoComplete="tel"
          value={form.phone} onChange={handleChange} error={errors.phone} />
        <TextField id="address" name="address" label={<>Địa chỉ <span className="font-normal text-gray-500">(tùy chọn)</span></>}
          placeholder="Số nhà, đường, phường, quận, thành phố" autoComplete="street-address"
          value={form.address} onChange={handleChange} error={errors.address} />

        <div>
          <TextField id="password" name="password" type="password" label="Mật khẩu" placeholder="Tạo mật khẩu"
            autoComplete="new-password" value={form.password} onChange={handleChange} error={errors.password} />
          <PasswordStrength password={form.password} />
        </div>

        <TextField id="confirm" name="confirm" type="password" label="Nhập lại mật khẩu" placeholder="Nhập lại mật khẩu"
          autoComplete="new-password" value={form.confirm} onChange={handleChange} error={errors.confirm} />

        <div>
          <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-600">
            <input type="checkbox" name="agree" checked={form.agree} onChange={handleChange}
              className="h-4 w-4 rounded border-gray-300 accent-green-600" />
            <span>
              Tôi đồng ý{' '}
              <Link to="/terms" className="font-medium text-green-700 hover:text-green-800">Điều khoản</Link>
              {' & '}
              <Link to="/privacy" className="font-medium text-green-700 hover:text-green-800">Chính sách bảo mật</Link>
            </span>
          </label>
          {errors.agree && <p className="mt-1.5 text-xs text-red-600">{errors.agree}</p>}
        </div>

        <Button type="submit" size="l" fullWidth loading={submitting}>Tiếp tục</Button>
      </form>

      <p className="mt-6 text-center text-sm text-gray-600">
        Đã có tài khoản?{' '}
        <Link to="/login" className="font-medium text-green-700 hover:text-green-800">Đăng nhập</Link>
      </p>
    </div>
  );
}