import { LayoutGrid, ChevronDown, Search, Zap, ShoppingCart } from 'lucide-react';

export function Logo() {
  return (
    <a className="logo" href="/">
      <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true">
        <path d="M17 2l13 7.5v15L17 32 4 24.5v-15z" fill="#16a34a" />
        <rect x="12.5" y="11" width="9" height="12" rx="2.5" fill="none" stroke="#fff" strokeWidth="2" />
        <path d="M17 8v3M17 23v3" stroke="#fff" strokeWidth="2" />
      </svg>
      <span>NOVA<b>TECH</b></span>
    </a>
  );
}

export function Header({ cartCount }) {
  return (
    <>
      <div className="topbar">Miễn phí vận chuyển cho đơn từ 2.000.000₫ • Hotline 1900 0000</div>
      <header className="header">
        <div className="container header-inner">
          <Logo />
          <button className="btn-outline category-btn" type="button">
            <LayoutGrid size={18} /> Danh mục <ChevronDown size={16} />
          </button>
          <label className="search">
            <Search size={18} />
            <input placeholder="Tìm laptop, chuột, bàn phím..." />
          </label>
          <a className="btn-outline ai-btn" href="/">
            <Zap size={18} /> Tư vấn AI
          </a>
          <button className="cart" type="button" aria-label="Giỏ hàng">
            <ShoppingCart size={22} />
            {cartCount > 0 && <span className="cart-badge">{cartCount}</span>}
          </button>
          <div className="user">
            <span className="avatar">NA</span>
            <span className="user-name">Nguyễn Văn An</span>
            <ChevronDown size={16} />
          </div>
        </div>
      </header>
    </>
  );
}

export function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-grid">
        <div>
          <Logo />
          <p className="footer-about">
            NOVATECH chuyên laptop, PC, màn hình và phụ kiện chính hãng, có tư vấn AI theo ngân sách.
          </p>
        </div>
        <div>
          <h4>Hỗ trợ khách hàng</h4>
          <ul>
            {['Hướng dẫn mua hàng', 'Chính sách đổi trả', 'Chính sách bảo hành', 'Tra cứu đơn hàng', 'Chính sách bảo mật'].map((t) => (
              <li key={t}><a href="#">{t}</a></li>
            ))}
          </ul>
        </div>
        <div>
          <h4>Danh mục</h4>
          <ul>
            {['Laptop', 'PC & Máy tính bộ', 'Màn hình', 'Chuột', 'Bàn phím', 'Tai nghe'].map((t) => (
              <li key={t}><a href="#">{t}</a></li>
            ))}
          </ul>
        </div>
        <div>
          <h4>Liên hệ</h4>
          <p>12 Nguyễn Văn Bảo, P.4, Q. Gò Vấp, TP. Hồ Chí Minh</p>
          <p>Hotline: 1900 0000</p>
          <p>Email: hotro@novatech.vn</p>
          <h4 className="newsletter-title">Đăng ký nhận tin</h4>
          <div className="newsletter">
            <input placeholder="Email của bạn" />
            <button className="btn-primary" type="button">Đăng ký</button>
          </div>
        </div>
      </div>
      <div className="copyright">© 2026 NOVATECH. Bảo lưu mọi quyền.</div>
    </footer>
  );
}
