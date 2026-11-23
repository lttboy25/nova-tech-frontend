import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, MailCheck } from 'lucide-react';
import Button from '../../components/Button';
import TextField from '../../components/TextField';
import AlertBanner from '../../components/AlertBanner';
import AuthIcon from '../../components/AuthIcon';
import PasswordStrength from '../../components/PasswordStrength';
import RegisterOtpForm from '../../components/RegisterOtpForm';
import { useToast } from '../../context/ToastContext';
import { register, registerManager } from '../../service/authService';
import { ERROR_CODE, parseApiError } from '../../utils/apiError';
import { GMAIL_REGEX, PHONE_REGEX } from '../../utils/format';
import { isPasswordValid } from '../../utils/password';

const INITIAL = { fullName: '', email: '', phone: '', address: '', password: '', role: 'CUSTOMER' };
const FORM_FIELDS = ['fullName', 'email', 'phone', 'address', 'password'];

// CUSTOMER -> POST /auth/register ; MANAGER -> POST /auth/register-manager (cần token MANAGER)
// Cả hai chỉ gửi OTP về email của tài khoản mới; nhập OTP (POST /auth/register/verify) mới tạo xong tài khoản.
const sendOtp = ({ role, ...payload }) => (role === 'MANAGER' ? registerManager(payload) : register(payload));

export default function AdminCreateUserPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const [form, setForm] = useState(INITIAL);
  const [errors, setErrors] = useState({});
  const [banner, setBanner] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [pending, setPending] = useState(null); // { data, sentAt } sau khi BE đã gửi OTP

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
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

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    const data = {
      role: form.role,
      fullName: form.fullName.trim(),
      email: form.email.trim().toLowerCase(),
      phone: form.phone.replace(/\s/g, ''),
      address: form.address.trim(),
      password: form.password,
    };
    setSubmitting(true);
    setBanner('');
    try {
      await sendOtp(data);
      setPending({ data, sentAt: Date.now() });
    } catch (err) {
      const { code, httpStatus, message, network, field, fieldErrors } = parseApiError(err);
      const serverFieldErrors = Object.fromEntries(Object.entries(fieldErrors).filter(([k]) => FORM_FIELDS.includes(k)));

      if (code === ERROR_CODE.USER_EXISTED) setBanner(message); // banner chung, không chỉ rõ email hay SĐT bị trùng
      else if (field && FORM_FIELDS.includes(field)) setErrors({ [field]: message });
      else if (Object.keys(serverFieldErrors).length) setErrors(serverFieldErrors);
      else if (httpStatus === 403) setBanner('Bạn không có quyền tạo tài khoản quản lý.');
      else if (network || (httpStatus && httpStatus < 500)) setBanner(message);
      else setBanner('Không tạo được tài khoản. Vui lòng thử lại.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    await sendOtp(pending.data);
    setPending((p) => ({ ...p, sentAt: Date.now() }));
  };

  const handleVerified = () => {
    toast.success('Tạo tài khoản thành công', `${pending.data.email} đã được kích hoạt.`);
    navigate('/admin/users', { replace: true });
  };

  const backLink = (
    <Link to="/admin/users" className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-green-700 hover:text-green-800">
      <ArrowLeft size={16} /> Quay lại danh sách tài khoản
    </Link>
  );

  // ---- Bước 2: nhập OTP ----
  if (pending) {
    return (
      <div className="mx-auto max-w-[480px]">
        {backLink}
        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-card">
          <AuthIcon icon={MailCheck} />
          <h1 className="text-center text-2xl font-semibold text-gray-900">Xác nhận tài khoản mới</h1>
          <p className="mb-8 mt-2 text-center text-sm text-gray-600">
            Mã OTP 6 số đã được gửi đến <span className="font-medium text-gray-900">{pending.data.email}</span>.
            Nhập mã để kích hoạt tài khoản {pending.data.role === 'MANAGER' ? 'quản lý' : 'khách hàng'}.
          </p>
          <RegisterOtpForm
            email={pending.data.email}
            sentAt={pending.sentAt}
            submitLabel="Kích hoạt tài khoản"
            onResend={handleResend}
            onVerified={handleVerified}
          />
          <Button variant="ghost" fullWidth className="mt-4" onClick={() => setPending(null)}>
            Sửa thông tin
          </Button>
        </div>
      </div>
    );
  }

  // ---- Bước 1: nhập thông tin ----
  return (
    <div className="mx-auto max-w-[640px]">
      {backLink}
      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-card">
        <h1 className="text-xl font-semibold text-gray-900">Thêm tài khoản</h1>
        <p className="mb-6 mt-1 text-sm text-gray-600">
          Hệ thống sẽ gửi mã OTP đến email của tài khoản mới để xác nhận trước khi kích hoạt.
        </p>

        {banner && <AlertBanner type="error">{banner}</AlertBanner>}

        <form onSubmit={handleSubmit} noValidate className="grid gap-5 sm:grid-cols-2">
          <TextField id="fullName" name="fullName" label="Họ và tên" placeholder="Nguyễn Văn An"
            value={form.fullName} onChange={handleChange} error={errors.fullName} />
          <TextField id="email" name="email" type="email" label="Email (Gmail)" placeholder="ten@gmail.com"
            value={form.email} onChange={handleChange} error={errors.email} />
          <TextField id="phone" name="phone" type="tel" label="Số điện thoại" placeholder="0901 234 567"
            value={form.phone} onChange={handleChange} error={errors.phone} />

          <div>
            <label htmlFor="role" className="mb-1.5 block text-sm font-medium text-gray-900">Vai trò</label>
            <select
              id="role"
              name="role"
              value={form.role}
              onChange={handleChange}
              className="h-10 w-full rounded-lg border border-gray-300 bg-white px-3 text-base text-gray-900 focus:border-green-600 focus:outline-none focus:ring-2 focus:ring-green-500/25 sm:text-sm"
            >
              <option value="CUSTOMER">Khách hàng (Customer)</option>
              <option value="MANAGER">Quản trị viên (Manager)</option>
            </select>
          </div>

          <TextField id="address" name="address" className="sm:col-span-2"
            label={<>Địa chỉ <span className="font-normal text-gray-500">(tùy chọn)</span></>}
            placeholder="Số nhà, đường, phường, quận, thành phố"
            value={form.address} onChange={handleChange} error={errors.address} />

          <div className="sm:col-span-2">
            <TextField id="password" name="password" type="password" label="Mật khẩu ban đầu" placeholder="Tạo mật khẩu"
              autoComplete="new-password" value={form.password} onChange={handleChange} error={errors.password} />
            <PasswordStrength password={form.password} />
          </div>

          <div className="flex justify-end gap-3 sm:col-span-2">
            <Button as={Link} to="/admin/users" variant="secondary">Hủy</Button>
            <Button type="submit" loading={submitting}>Gửi mã OTP</Button>
          </div>
        </form>
      </div>
    </div>
  );
}