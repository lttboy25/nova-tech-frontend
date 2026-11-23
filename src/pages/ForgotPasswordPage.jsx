import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Lock, Mail } from 'lucide-react';
import Button from '../components/Button';
import TextField from '../components/TextField';
import AlertBanner from '../components/AlertBanner';
import AuthIcon from '../components/AuthIcon';
import { useCountdown } from '../hooks/useCountdown';
import { forgotPassword } from '../service/authService';
import { parseApiError } from '../utils/apiError';
import { GMAIL_REGEX, maskEmail } from '../utils/format';
import { RESEND_COOLDOWN_SECONDS, saveResetFlow } from '../utils/resetFlow';

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [banner, setBanner] = useState('');
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [remaining, restart] = useCountdown(0);

  // BE chỉ nhận email @gmail.com (chữ thường)
  const cleanEmail = email.trim().toLowerCase();

  const send = async () => {
    setSubmitting(true);
    setBanner('');
    try {
      await forgotPassword(cleanEmail);
      saveResetFlow(cleanEmail);
      setSent(true);
      restart(RESEND_COOLDOWN_SECONDS); // BE chặn gửi lại trong 60s
    } catch (err) {
      const { message, network } = parseApiError(err);
      setBanner(network ? message : 'Không gửi được mã OTP. Vui lòng thử lại.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!cleanEmail) return setError('Vui lòng nhập email');
    if (!GMAIL_REGEX.test(cleanEmail)) return setError('Email phải là địa chỉ @gmail.com');
    send();
  };

  const backToLogin = (
    <Link to="/login" className="mt-6 flex items-center justify-center gap-2 text-sm font-medium text-green-700 hover:text-green-800">
      <ArrowLeft size={16} /> Quay lại đăng nhập
    </Link>
  );

  if (sent) {
    return (
      <div className="text-center">
        <AuthIcon icon={Mail} />
        <h1 className="text-[28px] font-semibold leading-9 text-gray-900">Kiểm tra email của bạn</h1>
        <p className="mb-8 mt-2 text-sm text-gray-600">
          Nếu <span className="font-medium text-gray-900">{maskEmail(cleanEmail)}</span> đã được đăng ký, chúng tôi đã gửi mã OTP đến hộp thư này. Mã có hiệu lực trong 5 phút.
        </p>
        {banner && <AlertBanner type="error">{banner}</AlertBanner>}
        <div className="space-y-3">
          <Button size="l" fullWidth onClick={() => navigate('/reset-password', { state: { email: cleanEmail } })}>
            Nhập mã OTP
          </Button>
          <Button variant="secondary" size="l" fullWidth disabled={remaining > 0} loading={submitting} onClick={send}
            className="disabled:bg-gray-50 disabled:text-gray-400">
            {remaining > 0 ? `Gửi lại sau ${remaining}s` : 'Gửi lại mã'}
          </Button>
        </div>
        {backToLogin}
      </div>
    );
  }

  return (
    <div>
      <AuthIcon icon={Lock} />
      <h1 className="text-center text-[28px] font-semibold leading-9 text-gray-900">Quên mật khẩu?</h1>
      <p className="mb-8 mt-2 text-center text-sm text-gray-600">Nhập email, chúng tôi sẽ gửi mã OTP</p>
      {banner && <AlertBanner type="error">{banner}</AlertBanner>}
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <TextField id="email" type="email" label="Email" icon={Mail} placeholder="ten@gmail.com" autoComplete="email"
          value={email} onChange={(e) => { setEmail(e.target.value); setError(''); }} error={error} />
        <Button type="submit" size="l" fullWidth loading={submitting}>Gửi mã OTP</Button>
      </form>
      {backToLogin}
    </div>
  );
}