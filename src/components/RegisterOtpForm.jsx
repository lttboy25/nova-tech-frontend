import { useState } from 'react';
import Button from './Button';
import AlertBanner from './AlertBanner';
import OtpInput from './OtpInput';
import { useCountdown } from '../hooks/useCountdown';
import { useToast } from '../context/ToastContext';
import { verifyRegister } from '../service/authService';
import { ERROR_CODE, parseApiError } from '../utils/apiError';
import { formatMmSs } from '../utils/format';
import { OTP_TTL_SECONDS, RESEND_COOLDOWN_SECONDS, secondsLeft } from '../utils/resetFlow';

const EMPTY_OTP = Array(6).fill('');

// Form nhập OTP xác thực đăng ký (POST /auth/register/verify), dùng chung cho:
//  - VerifyRegisterPage (khách tự đăng ký)
//  - AdminCreateUserPage (quản trị viên tạo tài khoản)
//
// Props:
//  email       – email nhận OTP
//  sentAt      – mốc thời gian (ms) lúc gửi OTP, để đồng hồ đếm đúng khi tải lại trang
//  onVerified  – async (data) => void, gọi khi xác thực thành công
//  onResend    – async () => void | false, gọi lại API đăng ký để gửi OTP mới; trả false = bỏ qua việc reset đồng hồ
export default function RegisterOtpForm({ email, sentAt, submitLabel = 'Xác nhận', onVerified, onResend }) {
  const toast = useToast();
  const [otp, setOtp] = useState(EMPTY_OTP);
  const [error, setError] = useState('');
  const [banner, setBanner] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [remaining, restart] = useCountdown(secondsLeft(sentAt, OTP_TTL_SECONDS));
  const [cooldown, restartCooldown] = useCountdown(secondsLeft(sentAt, RESEND_COOLDOWN_SECONDS));

  const code = otp.join('');
  const expired = remaining <= 0;

  const handleOtpChange = (next) => {
    setOtp(next);
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (code.length < 6) return setError('Vui lòng nhập đủ 6 số');
    setSubmitting(true);
    setBanner('');

    let data;
    try {
      data = await verifyRegister({ email, otp: code });
    } catch (err) {
      const { code: c, message, network } = parseApiError(err);
      if (c === ERROR_CODE.OTP_INCORRECT) setError('Mã OTP không đúng');
      else if (c === ERROR_CODE.OTP_INVALID) setError('Mã OTP đã hết hạn hoặc nhập sai quá nhiều lần. Vui lòng gửi lại mã.');
      else if (c === ERROR_CODE.USER_EXISTED) setBanner('Email này đã được đăng ký.');
      else setBanner(network ? message : 'Xác thực thất bại. Vui lòng thử lại.');
      setSubmitting(false);
      return;
    }

    await onVerified?.(data);
    setSubmitting(false);
  };

  const resend = async () => {
    if (cooldown > 0 || resending) return;
    setResending(true);
    try {
      const result = await onResend?.();
      if (result === false) return;
      setOtp(EMPTY_OTP);
      setError('');
      setBanner('');
      restart(OTP_TTL_SECONDS);
      restartCooldown(RESEND_COOLDOWN_SECONDS);
      toast.success('Đã gửi lại mã', 'Mã OTP mới đã được gửi, vui lòng kiểm tra email.');
    } catch (err) {
      toast.error('Không gửi được mã', parseApiError(err).message);
    } finally {
      setResending(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      {banner && <AlertBanner type="error">{banner}</AlertBanner>}

      <label className="mb-1.5 block text-sm font-medium text-gray-900">Mã OTP</label>
      <OtpInput value={otp} onChange={handleOtpChange} error={!!error} />
      {error && <p className="mt-2 text-xs text-red-600">{error}</p>}

      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-sm">
        {expired ? (
          <span className="text-red-600">Mã đã hết hạn</span>
        ) : (
          <span className="text-gray-600">
            Mã hết hạn sau <span className="font-medium text-gray-900">{formatMmSs(remaining)}</span>
          </span>
        )}
        <button
          type="button"
          onClick={resend}
          disabled={cooldown > 0 || resending}
          className="font-medium text-green-700 hover:text-green-800 disabled:cursor-not-allowed disabled:text-gray-400 disabled:hover:text-gray-400"
        >
          {cooldown > 0 ? `Gửi lại sau ${cooldown}s` : 'Gửi lại mã'}
        </button>
      </div>

      <Button type="submit" size="l" fullWidth loading={submitting} disabled={expired} className="mt-6">
        {submitLabel}
      </Button>
    </form>
  );
}