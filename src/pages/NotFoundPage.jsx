import { Link } from 'react-router-dom';
import { SearchX } from 'lucide-react';
import Button from '../components/Button';

// 404 – đường dẫn không tồn tại, hoặc nội dung (thương hiệu, danh mục...) không còn khả dụng.
// title/message cho phép trang khác dùng lại, vd BrandPage khi id sai hoặc thương hiệu đã ngừng.
export default function NotFoundPage({
  title = 'Không tìm thấy trang',
  message = 'Trang bạn tìm không tồn tại hoặc đã bị di chuyển.',
}) {
  return (
    <section className="mx-auto flex max-w-container flex-col items-center px-6 py-20 text-center sm:py-28">
      <div className="relative">
        <span aria-hidden="true" className="select-none text-[110px] font-extrabold leading-none text-green-100 sm:text-[200px]">
          404
        </span>
        <span className="absolute -bottom-5 left-1/2 flex size-14 -translate-x-1/2 items-center justify-center rounded-full border border-green-200 bg-white text-green-600 sm:size-16">
          <SearchX size={28} strokeWidth={1.5} />
        </span>
      </div>
      <h1 className="mt-14 text-2xl font-semibold text-gray-900 sm:text-[32px] sm:leading-10">{title}</h1>
      <p className="mt-3 max-w-md text-gray-600">{message}</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button as={Link} to="/" size="l">Về trang chủ</Button>
        <Button as={Link} to="/products" size="l" variant="secondary">Xem sản phẩm</Button>
      </div>
    </section>
  );
}
