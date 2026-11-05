import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Lock, Mail } from 'lucide-react';
import Button from '../components/Button';
import TextField from '../components/TextField';
import AlertBanner from '../components/AlertBanner';
import { useAuth } from '../hooks/useAuth';
import { ERROR_CODE, parseApiError } from '../utils/apiError';
import { resolvePostLogin } from '../utils/roles';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({ email: '', password: '', remember: false });
  const [fieldErrors, setFieldErrors] = useState({});
  const [banner, setBanner] = useState(null); // { type: 'error' | 'warning', message }
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, type, value, checked } = e.target;
    setForm((f) => ({ ...f, [name]: type === 'checkbox' ? checked : value }));
    setFieldErrors((errs) => ({ ...errs, [name]: undefined }));
    setBanner(null);
  };

  const validate = () => {
    const errs = {};
    if (!form.email.trim()) errs.email = 'Vui lòng nhập email';
    else if (!EMAIL_REGEX.test(form.email.trim())) errs.email = 'Email không hợp lệ';
    if (!form.password) errs.password = 'Vui lòng nhập mật khẩu';
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    setBanner(null);
    try {
      const profile = await login({ email: form.email.trim(), password: form.password, remember: form.remember });
      navigate(resolvePostLogin(profile, location.state?.from), { replace: true });
    } catch (err) {
      const { code, httpStatus, network, message } = parseApiError(err);
      if (code === ERROR_CODE.USER_INACTIVE) {
        setBanner({ type: 'warning', message: 'Tài khoản của bạn đã bị khóa. Vui lòng liên hệ quản trị viên' });
      } else if (
        [ERROR_CODE.INVALID_CREDENTIALS, ERROR_CODE.USER_NOT_EXISTED, ERROR_CODE.INVALID_PASSWORD].includes(code) ||
        httpStatus === 401
      ) {
        setBanner({ type: 'error', message: 'Email hoặc mật khẩu không chính xác' });
        setFieldErrors({ email: true, password: true });
      } else {
        setBanner({ type: 'error', message: network ? message : 'Đăng nhập thất bại. Vui lòng thử lại.' });
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <h1 className="text-[28px] font-semibold leading-9 text-gray-900">Chào mừng trở lại</h1>
      <p className="mb-8 mt-2 text-base text-gray-600">Đăng nhập để tiếp tục mua sắm và theo dõi đơn hàng.</p>

      {banner && <AlertBanner type={banner.type}>{banner.message}</AlertBanner>}

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <TextField
          id="email"
          name="email"
          type="email"
          label="Email"
          icon={Mail}
          placeholder="ten@email.com"
          autoComplete="email"
          value={form.email}
          onChange={handleChange}
          error={fieldErrors.email}
        />
        <TextField
          id="password"
          name="password"
          type="password"
          label="Mật khẩu"
          icon={Lock}
          placeholder="Nhập mật khẩu"
          autoComplete="current-password"
          value={form.password}
          onChange={handleChange}
          error={fieldErrors.password}
        />

        <div className="flex items-center justify-between">
          <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-600">
            <input
              type="checkbox"
              name="remember"
              checked={form.remember}
              onChange={handleChange}
              className="h-4 w-4 rounded border-gray-300 accent-green-600"
            />
            Ghi nhớ đăng nhập
          </label>
          <Link to="/forgot-password" className="text-sm font-medium text-green-700 hover:text-green-800">
            Quên mật khẩu?
          </Link>
        </div>

        <Button type="submit" size="l" fullWidth loading={submitting}>
          Đăng nhập
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-gray-600">
        Chưa có tài khoản?{' '}
        <Link to="/register" className="font-medium text-green-700 hover:text-green-800">
          Đăng ký ngay
        </Link>
      </p>
    </div>
  );
}
