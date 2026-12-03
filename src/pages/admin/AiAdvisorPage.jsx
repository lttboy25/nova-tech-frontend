import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, Laptop, Monitor, Headphones, Send, ShoppingCart, Zap, Cpu } from 'lucide-react';
import ProductCard from '../../components/ai-advisor/ProductCard.jsx';
import '../../styles/ai-advisor.css';
import { consult, getHistory, getProduct } from '../../utils/api.js';
import useAddToCart from '../../hooks/useAddToCart.js';

const STARTERS = [
  { icon: Laptop, title: 'Laptop học lập trình', desc: 'Ngân sách 25 triệu, ưu tiên pin trâu', text: 'Mình cần laptop học lập trình, ngân sách khoảng 25 triệu, ưu tiên pin trâu' },
  { icon: Cpu, title: 'PC gaming tầm trung', desc: 'Chơi game 2K, ngân sách 30 triệu', text: 'Mình cần PC gaming chơi game 2K, ngân sách 30 triệu' },
  { icon: Monitor, title: 'Setup làm việc tại nhà', desc: 'Màn hình, bàn phím và chuột đồng bộ', text: 'Mình muốn setup làm việc tại nhà gồm màn hình, bàn phím và chuột đồng bộ' },
  { icon: Headphones, title: 'Tai nghe chống ồn', desc: 'Dùng ở văn phòng và khi di chuyển', text: 'Mình cần tai nghe chống ồn dùng ở văn phòng và khi di chuyển' },
];

const FILTERS = {
  budget: { label: 'Ngân sách', options: ['Dưới 15 triệu', '15 - 25 triệu', '25 - 40 triệu', 'Trên 40 triệu'] },
  purpose: { label: 'Mục đích', options: ['Học tập, văn phòng', 'Lập trình', 'Gaming', 'Đồ họa, dựng phim'] },
  brand: { label: 'Thương hiệu', options: ['ASUS', 'Apple', 'Dell', 'HP', 'Lenovo', 'Acer'] },
};

const FOLLOW_UPS = [];

let nextId = 1;
const CONV_KEY = 'aiConversationId';

function newConversationId() {
  const id = crypto.randomUUID();
  try { sessionStorage.setItem(CONV_KEY, id); } catch { /* bỏ qua nếu bị chặn */ }
  return id;
}

function getConversationId() {
  try {
    return sessionStorage.getItem(CONV_KEY) || newConversationId();
  } catch {
    return crypto.randomUUID();
  }
}

function FilterSelect({ name, value, onChange }) {
  const f = FILTERS[name];
  return (
    <label className="filter">
      <select value={value} onChange={(e) => onChange(name, e.target.value)} className={value ? 'has-value' : ''}>
        <option value="">{f.label}</option>
        {f.options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
      <ChevronDown size={16} />
    </label>
  );
}

export default function AiAdvisorPage() {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [input, setInput] = useState('');
  const [filters, setFilters] = useState({ budget: '', purpose: '', brand: '' });
  const bottomRef = useRef(null);
  const [conversationId, setConversationId] = useState(getConversationId);
  const addItem = useAddToCart();

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, loading]);

  // Tải lại trang / đổi cuộc trò chuyện: hiện lại lịch sử đã lưu ở server (rỗng nếu là cuộc trò chuyện mới)
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const history = await getHistory(conversationId);
        const restored = await Promise.all(history.map(async (h) => {
          if (h.role === 'user') return { id: nextId++, role: 'user', text: h.text };
          const ids = h.productIds ?? [];
          const results = await Promise.allSettled(ids.map(getProduct));
          const products = results.filter((r) => r.status === 'fulfilled').map((r) => r.value);
          return { id: nextId++, role: 'ai', text: h.text, products, failedCount: ids.length - products.length };
        }));
        if (!cancelled && restored.length) setMessages((m) => [...restored, ...m]);
      } catch { /* chưa đăng nhập hoặc lỗi mạng -> bắt đầu trống */ }
    })();
    return () => { cancelled = true; };
  }, [conversationId]);

  const setFilter = (k, v) => setFilters((f) => ({ ...f, [k]: v }));

  // Gộp ô nhập + bộ lọc thành một câu hỏi gửi cho backend
  const buildMessage = (text) => {
    const extra = [];
    if (filters.budget) extra.push(`Ngân sách: ${filters.budget}`);
    if (filters.purpose) extra.push(`Mục đích: ${filters.purpose}`);
    if (filters.brand) extra.push(`Thương hiệu ưu tiên: ${filters.brand}`);
    return extra.length ? `${text}. ${extra.join('. ')}` : text;
  };

  // display: nội dung hiện trong bubble; payload: nội dung thật gửi backend
  async function send(display, payload = buildMessage(display)) {
    const text = display.trim();
    if (!text || loading) return;
    setMessages((m) => [...m, { id: nextId++, role: 'user', text }]);
    setInput('');
    setLoading(true);
    try {
      const { answer, productIds, cartAdded } = await consult(payload, conversationId);
      const results = await Promise.allSettled(productIds.map(getProduct));
      const products = results.filter((r) => r.status === 'fulfilled').map((r) => r.value);
      results.filter((r) => r.status === 'rejected').forEach((r) => console.warn('Không tải được sản phẩm:', r.reason));
      setMessages((m) => [...m, { id: nextId++, role: 'ai', text: answer, products, cartAdded, failedCount: productIds.length - products.length }]);
    } catch (err) {
      setMessages((m) => [...m, { id: nextId++, role: 'ai', error: err.message || 'Không kết nối được tới máy chủ', retry: payload, retryText: text }]);
    } finally {
      setLoading(false);
    }
  }

  const startNewChat = () => {
  if (loading) return;
  setConversationId(newConversationId());
  setMessages([]);
  setInput('');
};

  const lastUserNeed = [...messages].reverse().find((m) => m.role === 'user' && !FOLLOW_UPS.includes(m.text))?.text;
  

  const last = messages[messages.length - 1];
  const showFollowUps = !loading && last?.role === 'ai' && last.products?.length > 0;

  const addToCart = async () => {
    try {
      // API chỉ nhận productId, mỗi lần gọi thêm 1 sản phẩm → lặp qty lần
      for (let i = 0; i < qty; i++) {
        await addProductToCart(product.id);
      }
      setToast({ title: 'Đã thêm vào giỏ hàng', message: `${product.name} (x${qty}) đã có trong giỏ.` });
      return true;
    } catch (err) {
      setToast({
        title: 'Không thể thêm vào giỏ',
        message: err.response?.data?.message || 'Vui lòng đăng nhập và thử lại.',
      });
      return false;
    }
  };

  return (
    <>
      <div className="ai-advisor">
      <main className="main">
        <div className="hero">
          <span className="hero-icon"><Zap size={30} /></span>
          <h1>Trợ lý tư vấn NOVATECH</h1>
          <p>Cho mình biết nhu cầu, ngân sách và mục đích sử dụng</p>
          {messages.length > 0 && (
            <button type="button" className="btn-outline small" onClick={startNewChat} disabled={loading}>
              Cuộc trò chuyện mới
            </button>
          )}
        </div>

        <section className="chat">
          <div className="chat-body">
            {messages.length === 0 && !loading ? (
              <div className="empty">
                <h2>Bạn muốn bắt đầu từ đâu?</h2>
                <p>Chọn một gợi ý hoặc tự nhập nhu cầu bên dưới.</p>
                <div className="starters">
                  {STARTERS.map(({ icon: Icon, title, desc, text }) => (
                    <button key={title} type="button" className="starter" onClick={() => send(text)}>
                      <span className="starter-icon"><Icon size={22} /></span>
                      <span><strong>{title}</strong><small>{desc}</small></span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="messages">
                {messages.map((m) =>
                  m.role === 'user' ? (
                    <div key={m.id} className="row-user"><div className="bubble-user">{m.text}</div></div>
                  ) : (
                    <div key={m.id} className="row-ai">
                      <span className="ai-avatar"><Zap size={18} /></span>
                      <div className="ai-content">
                        {m.error ? (
                          <div className="bubble-ai error">
                            <p>Không nhận được tư vấn: {m.error}</p>
                            <button className="btn-outline small" type="button" onClick={() => send(m.retryText, m.retry)}>Thử lại</button>
                          </div>
                        ) : (
                          <>
                            <div className="bubble-ai">{m.text}</div>
                            {m.cartAdded?.length > 0 && (
                              <div className="cart-added">
                                <p className="cart-added-title"><ShoppingCart size={18} /> Đã thêm vào giỏ hàng</p>
                                <ul>
                                  {m.cartAdded.map((it) => (
                                    <li key={`${it.productId}-${it.variantId ?? ''}`}>
                                      {it.quantity} × {it.name}{it.variantName ? ` (${it.variantName})` : ''}
                                    </li>
                                  ))}
                                </ul>
                                <Link to="/cart" className="cart-added-link">Xem giỏ hàng →</Link>
                              </div>
                            )}
                            {m.products?.length > 0 && (
                              <div className="products">
                                {m.products.map((p) => (
                                  <ProductCard
                                    key={p.id}
                                    product={p}
                                    onView={(x) => window.open(`/products/${x.id}`, '_blank')}  /* đổi theo route chi tiết sản phẩm của dự án */
                                    onAdd={(x) => addItem(x)}  /* nối với hàm thêm giỏ hàng của dự án */
                                  />
                                ))}
                              </div>
                            )}
                            {m.failedCount > 0 && (
                              <p className="note">{m.failedCount} sản phẩm không tải được chi tiết (xem console và kiểm tra endpoint GET /products/{'{id}'}).</p>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  )
                )}
                {loading && (
                  <div className="row-ai">
                    <span className="ai-avatar"><Zap size={18} /></span>
                    <div className="bubble-ai typing">
                      <span className="dots"><i /><i /><i /></span> Đang phân tích nhu cầu của bạn...
                    </div>
                  </div>
                )}
                {showFollowUps && (
                  <div className="chips">
                    {FOLLOW_UPS.map((c) => (
                      <button key={c} type="button" className="chip" onClick={() => sendFollowUp(c)}>{c}</button>
                    ))}
                  </div>
                )}
                <div ref={bottomRef} />
              </div>
            )}
          </div>

          <div className="composer">
            <div className="filters">
              {Object.keys(FILTERS).map((k) => (
                <FilterSelect key={k} name={k} value={filters[k]} onChange={setFilter} />
              ))}
            </div>
            <form className="input-row" onSubmit={(e) => { e.preventDefault(); send(input); }}>
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Nhập nhu cầu của bạn..."
                disabled={loading}
                autoFocus
              />
              <button className="send" type="submit" disabled={loading || !input.trim()} aria-label="Gửi">
                <Send size={22} />
              </button>
            </form>
          </div>
        </section>
      </main>
      </div>
    </>
  );
}
