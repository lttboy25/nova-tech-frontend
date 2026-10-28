import { useAuth } from '../hooks/useAuth';

// Tạm thời: chỉ hiển thị 1 dòng để xác nhận đăng nhập thành công
export default function HomePage() {
  const { user } = useAuth();
  return (
    <section className="mx-auto max-w-container px-6 py-32 text-center">
      <h1 className="text-3xl font-semibold text-gray-900">Đây là trang chủ</h1>
      {user && (
        <p className="mt-3 text-gray-600">
          Đã đăng nhập: <span className="font-medium text-green-700">{user.fullName || user.email}</span>
        </p>
      )}
    </section>
  );
}
