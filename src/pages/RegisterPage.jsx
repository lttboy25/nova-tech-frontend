import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Button from '../components/Button';
import TextField from '../components/TextField';
import AlertBanner from '../components/AlertBanner';
import PasswordStrength from '../components/PasswordStrength';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../context/ToastContext';
import * as authService from '../service/authService';
import { updateProfile } from '../service/userService';
import { ERROR_CODE, parseApiError } from '../utils/apiError';
import { EMAIL_REGEX, PHONE_REGEX } from '../utils/format';
import { isPasswordValid } from '../utils/password';

const INITIAL = { fullName: '', email: '', phone: '', address: '', password: '', confirm: '', agree: false };

// BE yêu cầu username -> lấy phần trước @ của email
const usernameFromEmail = (email) => email.split('@')[0].replace(/[^a-zA-Z0-9._-]/g, '');

export default function RegisterPage() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState(INITIAL);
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
    if (!form.fullName.trim()) errs.fullName = 'Vui lòng nhập họ và tên';
    if (!form.email.trim()) errs.email = 'Vui lòng nhập email';
    else if (!EMAIL_REGEX.test(form.email.trim())) errs.email = 'Email không hợp lệ';
    if (!form.phone.trim()) errs.phone = 'Vui lòng nhập số điện thoại';
    else if (!PHONE_REGEX.test(form.phone.replace(/\s/g, ''))) errs.phone = 'Số điện thoại không hợp lệ';
    if (!form.password) errs.password = 'Vui lòng nhập mật khẩu';
    else if (!isPasswordValid(form.password)) errs.password = 'Mật khẩu chưa đáp ứng yêu cầu bên dưới';
    if (!form.confirm) errs.confirm = 'Vui lòng nhập lại mật khẩu';
    else if (form.confirm !== form.password) errs.confirm = 'Mật khẩu nhập lại không khớp';
    if (!form.agree) errs.agree = 'Vui lòng đồng ý Điều khoản & Chính sách bảo mật';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    const email = form.email.trim();
    const username = usernameFromEmail(email);
    setSubmitting(true);
    setBanner('');

    try {
      await authService.register({ username, fullname: form.fullName.trim(), email, password: form.password });
    } catch (err) {
      const { code, message, network } = parseApiError(err);
      if (code === ERROR_CODE.USER_EXISTED) setErrors({ email: 'Email đã được sử dụng' });
      else setBanner(network ? message : 'Đăng ký thất bại. Vui lòng thử lại.');
      setSubmitting(false);
      return;
    }

    // Đăng ký xong -> đăng nhập luôn, rồi lưu SĐT/địa chỉ (BE chưa nhận 2 trường này khi đăng ký)
    try {
      const profile = await login({ email, password: form.password, remember: false });
      try {
        await updateProfile({
          fullName: form.fullName.trim(),
          username: profile?.username || username,
          phone: form.phone.replace(/\s/g, ''),
          address: form.address.trim(),
        });
      } catch {
        /* không chặn luồng đăng ký nếu cập nhật SĐT/địa chỉ lỗi – người dùng sửa lại ở trang hồ sơ */
      }
      toast.success('Đăng ký thành công', 'Chào mừng bạn đến với NOVATECH!');
      navigate('/', { replace: true });
    } catch {
      toast.success('Đăng ký thành công', 'Vui lòng đăng nhập để tiếp tục.');
      navigate('/login', { replace: true });
    }
  };

  return (
    <div>
      <h1 className="text-[28px] font-semibold leading-9 text-gray-900">Tạo tài khoản</h1>
      <p className="mb-6 mt-2 text-base text-gray-600">Đăng ký để theo dõi đơn hàng và nhận tư vấn AI.</p>

      {banner && <AlertBanner type="error">{banner}</AlertBanner>}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <TextField id="fullName" name="fullName" label="Họ và tên" placeholder="Nguyễn Văn An" autoComplete="name"
          value={form.fullName} onChange={handleChange} error={errors.fullName} />
        <TextField id="email" name="email" type="email" label="Email" placeholder="ten@email.com" autoComplete="email"
          value={form.email} onChange={handleChange} error={errors.email} />
        <TextField id="phone" name="phone" type="tel" label="Số điện thoại" placeholder="0901 234 567" autoComplete="tel"
          value={form.phone} onChange={handleChange} error={errors.phone} />
        <TextField id="address" name="address" label={<>Địa chỉ <span className="font-normal text-gray-500">(tùy chọn)</span></>}
          placeholder="Số nhà, đường, phường, quận, thành phố" autoComplete="street-address"
          value={form.address} onChange={handleChange} />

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

        <Button type="submit" size="l" fullWidth loading={submitting}>Đăng ký</Button>
      </form>

      <p className="mt-6 text-center text-sm text-gray-600">
        Đã có tài khoản?{' '}
        <Link to="/login" className="font-medium text-green-700 hover:text-green-800">Đăng nhập</Link>
      </p>
    </div>
  );
}
