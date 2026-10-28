import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { ArrowLeft, Check, ShieldCheck } from 'lucide-react';
import Button from '../components/Button';
import AlertBanner from '../components/AlertBanner';
import AuthIcon from '../components/AuthIcon';
import OtpInput from '../components/OtpInput';
import { useCountdown } from '../hooks/useCountdown';
import { useToast } from '../context/ToastContext';
import { forgotPassword, verifyOtp } from '../service/authService';
import { ERROR_CODE, parseApiError } from '../utils/apiError';
import { formatMmSs, maskEmail } from '../utils/format';

const OTP_SECONDS = 300; // OTP có hiệu lực 5 phút
const EMPTY_OTP = Array(6).fill('');

// LƯU Ý: BE (POST /auth/verify-otp) xác thực OTP rồi TỰ SINH mật khẩu mới và gửi về email,
// nên trang này chỉ nhập OTP – không có ô nhập mật khẩu mới như bản thiết kế.
export default function ResetPasswordPage() {
  const email = useLocation().state?.email;
  const toast = useToast();
  const [otp, setOtp] = useState(EMPTY_OTP);
  const [error, setError] = useState('');
  const [banner, setBanner] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [remaining, restart] = useCountdown(OTP_SECONDS);

  useEffect(() => setError(''), [otp]);

  if (!email) return <Navigate to="/forgot-password" replace />;

  const code = otp.join('');
  const expired = remaining <= 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (code.length < 6) return setError('Vui lòng nhập đủ 6 số');
    setSubmitting(true);
    setBanner('');
    try {
      await verifyOtp({ email, otp: code });
      setDone(true);
    } catch (err) {
      const { code: c, message, network } = parseApiError(err);
      if (c === ERROR_CODE.OTP_INCORRECT) setError('Mã OTP không đúng');
      else if (c === ERROR_CODE.OTP_INVALID) setError('Mã OTP đã hết hạn hoặc không hợp lệ');
      else setBanner(network ? message : 'Xác thực thất bại. Vui lòng thử lại.');
    } finally {
      setSubmitting(false);
    }
  };

  const resend = async () => {
    try {
      await forgotPassword(email);
      setOtp(EMPTY_OTP);
      restart(OTP_SECONDS);
      toast.success('Đã gửi lại mã', `Mã OTP mới đã được gửi đến ${maskEmail(email)}`);
    } catch {
      toast.error('Không gửi được mã', 'Vui lòng thử lại sau.');
    }
  };

  if (done) {
    return (
      <div className="text-center">
        <div className="mx-auto mb-6 flex h-[72px] w-[72px] items-center justify-center rounded-full bg-green-100 text-green-600">
          <Check size={40} strokeWidth={2} />
        </div>
        <h1 className="text-[28px] font-semibold leading-9 text-gray-900">Xác thực thành công</h1>
        <p className="mb-8 mt-2 text-sm text-gray-600">
          Mật khẩu mới đã được gửi về <span className="font-medium text-gray-900">{maskEmail(email)}</span>.
          Hãy đăng nhập và đổi mật khẩu ngay tại mục Đổi mật khẩu.
        </p>
        <Button as={Link} to="/login" size="l" fullWidth>Đăng nhập</Button>
      </div>
    );
  }

  return (
    <div>
      <AuthIcon icon={ShieldCheck} />
      <h1 className="text-center text-[28px] font-semibold leading-9 text-gray-900">Nhập mã OTP</h1>
      <p className="mb-8 mt-2 text-center text-sm text-gray-600">
        Nhập mã OTP 6 số đã gửi đến <span className="font-medium text-gray-900">{maskEmail(email)}</span>.
        Mật khẩu mới sẽ được gửi về email của bạn.
      </p>

      {banner && <AlertBanner type="error">{banner}</AlertBanner>}

      <form onSubmit={handleSubmit} noValidate>
        <label className="mb-1.5 block text-sm font-medium text-gray-900">Mã OTP</label>
        <OtpInput value={otp} onChange={setOtp} error={!!error} />
        {error && <p className="mt-2 text-xs text-red-600">{error}</p>}

        <div className="mt-3 flex items-center justify-between text-sm">
          {expired ? (
            <span className="text-red-600">Mã đã hết hạn</span>
          ) : (
            <span className="text-gray-600">Mã hết hạn sau <span className="font-medium text-gray-900">{formatMmSs(remaining)}</span></span>
          )}
          <button type="button" onClick={resend} className="font-medium text-green-700 hover:text-green-800">Gửi lại mã</button>
        </div>

        <Button type="submit" size="l" fullWidth loading={submitting} disabled={expired} className="mt-6">
          Xác nhận
        </Button>
      </form>

      <Link to="/login" className="mt-6 flex items-center justify-center gap-2 text-sm font-medium text-green-700 hover:text-green-800">
        <ArrowLeft size={16} /> Quay lại đăng nhập
      </Link>
    </div>
  );
}
