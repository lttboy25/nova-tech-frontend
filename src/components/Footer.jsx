import { Link } from 'react-router-dom';
import Logo from './Logo';
import Button from './Button';

const SUPPORT = ['Hướng dẫn mua hàng', 'Chính sách đổi trả', 'Chính sách bảo hành', 'Tra cứu đơn hàng', 'Chính sách bảo mật'];
const CATEGORIES = ['Laptop', 'PC & Máy tính bộ', 'Màn hình', 'Chuột', 'Bàn phím', 'Tai nghe'];

function Column({ title, children }) {
  return (
    <div>
      <h3 className="mb-4 text-sm font-semibold text-gray-900">{title}</h3>
      {children}
    </div>
  );
}

export default function Footer() {
  return (
    <footer className="border-t border-gray-200 bg-gray-50">
      <div className="mx-auto grid max-w-container gap-10 px-6 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Logo />
          <p className="mt-4 max-w-xs text-sm leading-6 text-gray-600">
            NOVATECH chuyên laptop, PC, màn hình và phụ kiện chính hãng, có tư vấn AI theo ngân sách.
          </p>
        </div>

        <Column title="Hỗ trợ khách hàng">
          <ul className="space-y-2.5 text-sm text-gray-600">
            <li><Link to="/about" className="hover:text-green-700">Về chúng tôi</Link></li>
            {SUPPORT.map((t) => (
              <li key={t}><a href="#" className="hover:text-green-700">{t}</a></li>
            ))}
          </ul>
        </Column>

        <Column title="Danh mục">
          <ul className="space-y-2.5 text-sm text-gray-600">
            {CATEGORIES.map((t) => (
              <li key={t}><a href="#" className="hover:text-green-700">{t}</a></li>
            ))}
          </ul>
        </Column>

        <Column title="Liên hệ">
          <div className="space-y-2.5 text-sm text-gray-600">
            <p>12 Nguyễn Văn Bảo, P.4, Q. Gò Vấp, TP. Hồ Chí Minh</p>
            <p>Hotline: 1900 0000</p>
            <p>Email: hotro@novatech.vn</p>
          </div>
          <h3 className="mb-3 mt-6 text-sm font-semibold text-gray-900">Đăng ký nhận tin</h3>
          <form onSubmit={(e) => e.preventDefault()} className="flex gap-2">
            <input
              type="email"
              placeholder="Email của bạn"
              className="h-10 min-w-0 flex-1 rounded-lg border border-gray-300 bg-white px-3 text-base placeholder:text-gray-400 focus:border-green-600 focus:outline-none focus:ring-2 focus:ring-green-500/25 sm:text-sm"
            />
            <Button type="submit">Đăng ký</Button>
          </form>
        </Column>
      </div>

      <div className="border-t border-gray-200 py-5 text-center text-sm text-gray-600">
        © 2026 NOVATECH. Bảo lưu mọi quyền.
      </div>
    </footer>
  );
}
