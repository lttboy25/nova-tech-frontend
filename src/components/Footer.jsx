import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Logo from './Logo';
import Button from './Button';
import { listCategories } from '../service/categoryService';
import { useComingSoon } from '../context/ComingSoonContext';

// Trang hỗ trợ (pages/SupportPage.jsx, route /support/:slug)
const SUPPORT = [
  ['Hướng dẫn mua hàng', '/support/huong-dan-mua-hang'],
  ['Chính sách đổi trả', '/support/chinh-sach-doi-tra'],
  ['Chính sách bảo hành', '/support/chinh-sach-bao-hanh'],
  ['Tra cứu đơn hàng', '/support/tra-cuu-don-hang'],
  ['Chính sách bảo mật', '/support/chinh-sach-bao-mat'],
];
const FOOTER_CATEGORY_LIMIT = 6;

// Danh mục thật từ GET /categories (chỉ danh mục đang hiển thị), ưu tiên danh mục nhiều sản phẩm.
// Lỗi tải -> trả mảng rỗng, footer chỉ còn link "Xem tất cả sản phẩm".
function useFooterCategories() {
  const [state, setState] = useState({ loading: true, items: [] });
  useEffect(() => {
    let cancelled = false;
    listCategories()
      .then((all) => {
        if (cancelled) return;
        const items = all
          .filter((c) => c.id && c.status === 'ACTIVE')
          .sort((a, b) => (b.productCount ?? 0) - (a.productCount ?? 0))
          .slice(0, FOOTER_CATEGORY_LIMIT);
        setState({ loading: false, items });
      })
      .catch(() => !cancelled && setState({ loading: false, items: [] }));
    return () => { cancelled = true; };
  }, []);
  return state;
}

function Column({ title, children }) {
  return (
    <div>
      <h3 className="mb-4 text-sm font-semibold text-gray-900">{title}</h3>
      {children}
    </div>
  );
}

export default function Footer() {
  const categories = useFooterCategories();
  const comingSoon = useComingSoon();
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
            {SUPPORT.map(([t, to]) => (
              <li key={to}><Link to={to} className="hover:text-green-700">{t}</Link></li>
            ))}
          </ul>
        </Column>

        <Column title="Danh mục">
          <ul className="space-y-2.5 text-sm text-gray-600">
            {categories.loading
              ? Array.from({ length: 4 }, (_, i) => (
                  <li key={i} aria-hidden="true" className="h-4 w-28 animate-pulse rounded bg-gray-200" />
                ))
              : categories.items.map((c) => (
                  <li key={c.id}>
                    <Link to={`/categories/${c.id}`} className="hover:text-green-700">{c.name}</Link>
                  </li>
                ))}
            <li>
              <Link to="/products" className="font-medium text-green-700 hover:text-green-800">Xem tất cả sản phẩm →</Link>
            </li>
          </ul>
        </Column>

        <Column title="Liên hệ">
          <div className="space-y-2.5 text-sm text-gray-600">
            <p>12 Nguyễn Văn Bảo, P.4, Q. Gò Vấp, TP. Hồ Chí Minh</p>
            <p>Hotline: 1900 0000</p>
            <p>Email: hotro@novatech.vn</p>
          </div>
          <h3 className="mb-3 mt-6 text-sm font-semibold text-gray-900">Đăng ký nhận tin</h3>
          <form onSubmit={(e) => { e.preventDefault(); comingSoon('Đăng ký nhận tin qua email'); }} className="flex gap-2">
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
