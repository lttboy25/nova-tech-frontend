import { Link } from 'react-router-dom';
import Button from '../components/Button';

// Các route chưa làm (/register, /profile, /cart...) sẽ rơi vào trang này
export default function PlaceholderPage() {
  return (
    <section className="mx-auto max-w-container px-6 py-32 text-center">
      <h1 className="text-2xl font-semibold text-gray-900">Trang đang được xây dựng</h1>
      <p className="mt-2 text-gray-600">Chức năng này sẽ sớm có mặt.</p>
      <Button as={Link} to="/" className="mt-6">Về trang chủ</Button>
    </section>
  );
}
