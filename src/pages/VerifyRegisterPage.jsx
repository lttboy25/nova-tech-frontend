import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, MailCheck } from 'lucide-react';
import AuthIcon from '../components/AuthIcon';
import RegisterOtpForm from '../components/RegisterOtpForm';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../context/ToastContext';
import { register } from '../service/authService';
import { maskEmail } from '../utils/format';
import { clearRegisterFlow, getPendingRegistration, loadRegisterFlow, saveRegisterFlow } from '../utils/registerFlow';
import { resolvePostLogin } from '../utils/roles';

// Bước 2 của đăng ký: BE đã gửi OTP về email (POST /auth/register),
// nhập OTP ở đây để tạo tài khoản (POST /auth/register/verify).
export default function VerifyRegisterPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  const { login } = useAuth();

  // Ưu tiên tiến trình đã lưu (có mốc thời gian gửi thật); không có thì dùng email từ trang trước
  const [flow] = useState(() => {
    const stateEmail = location.state?.email;
    const saved = loadRegisterFlow();
    if (saved && (!stateEmail || saved.email === stateEmail)) return saved;
    return stateEmail ? { email: stateEmail, sentAt: Date.now() } : null;
  });

  if (!flow) return <Navigate to="/register" replace />;
  const { email } = flow;

  const handleResend = async () => {
    const pending = getPendingRegistration();
    if (!pending) {
      // Tải lại trang làm mất mật khẩu trong RAM -> không gửi lại được, phải nhập lại biểu mẫu
      toast.error('Cần nhập lại thông tin', 'Vui lòng điền lại biểu mẫu đăng ký để nhận mã mới.');
      navigate('/register', { replace: true, state: { email } });
      return false;
    }
    await register(pending);
    saveRegisterFlow(pending);
    return true;
  };

  const handleVerified = async () => {
    const pending = getPendingRegistration();
    clearRegisterFlow();

    // Còn mật khẩu trong RAM -> tự đăng nhập luôn
    if (pending?.password) {
      try {
        const profile = await login({ email, password: pending.password, remember: false });
        toast.success('Đăng ký thành công', 'Chào mừng bạn đến với NOVATECH!');
        navigate(resolvePostLogin(profile), { replace: true });
        return;
      } catch {
        /* rơi xuống: yêu cầu đăng nhập thủ công */
      }
    }
    toast.success('Đăng ký thành công', 'Vui lòng đăng nhập để tiếp tục.');
    navigate('/login', { replace: true });
  };

  return (
    <div>
      <AuthIcon icon={MailCheck} />
      <h1 className="text-center text-[28px] font-semibold leading-9 text-gray-900">Xác nhận email</h1>
      <p className="mb-8 mt-2 text-center text-sm text-gray-600">
        Nhập mã OTP 6 số đã gửi đến <span className="font-medium text-gray-900">{maskEmail(email)}</span> để hoàn tất đăng ký.
      </p>

      <RegisterOtpForm
        email={email}
        sentAt={flow.sentAt}
        submitLabel="Hoàn tất đăng ký"
        onResend={handleResend}
        onVerified={handleVerified}
      />

      <Link
        to="/register"
        state={{ email }}
        className="mt-6 flex items-center justify-center gap-2 text-sm font-medium text-green-700 hover:text-green-800"
      >
        <ArrowLeft size={16} /> Quay lại đăng ký
      </Link>
    </div>
  );
}