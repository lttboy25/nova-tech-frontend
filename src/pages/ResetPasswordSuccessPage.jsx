import { Link, Navigate, useLocation } from 'react-router-dom';
import { Check } from 'lucide-react';
import Button from '../components/Button';
import { maskEmail } from '../utils/format';

// Trang thông báo sau khi xác thực OTP thành công.
// Email được truyền qua location.state từ ResetPasswordPage; không có thì quay về đăng nhập.
export default function ResetPasswordSuccessPage() {
    const location = useLocation();
    const email = location.state?.email;

    if (!email) return <Navigate to="/login" replace />;

    return (
        <div className="text-center">
            <div className="mx-auto mb-6 flex h-[72px] w-[72px] items-center justify-center rounded-full bg-green-100 text-green-600">
                <Check size={40} strokeWidth={2} />
            </div>
            <h1 className="text-[28px] font-semibold leading-9 text-gray-900">Mật khẩu mới đã được gửi</h1>
            <p className="mb-8 mt-2 text-sm text-gray-600">
                Mật khẩu mới đã được gửi về email <span className="font-medium text-gray-900">{maskEmail(email)}</span>.
                Hãy đăng nhập bằng mật khẩu này và đổi mật khẩu ngay tại mục Đổi mật khẩu.
            </p>
            <Button as={Link} to="/login" replace size="l" fullWidth>Quay về đăng nhập</Button>
        </div>
    );
}