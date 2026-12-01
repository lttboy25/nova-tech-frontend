import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from './useAuth';
import { useToast } from '../context/ToastContext';
import { addProductToCart } from '../service/cartService';
import { getProduct } from '../service/productApi';
import { track } from '../utils/tracker';
import { addToGuestCart } from '../utils/guestCart';

const VARIANT_REQUIRED = 1513; // ErrorCode.VARIANT_REQUIRED ở BE

/**
 * Thêm vào giỏ: addToCart(product, qty = 1, variant = null)
 * - Sản phẩm có biến thể (màu, dung lượng...) mà chưa chọn -> chuyển sang trang chi tiết để khách chọn.
 * - Guest: lưu giỏ tạm trong sessionStorage; đã đăng nhập: gọi API.
 */
export default function useAddToCart() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();

  const requireLogin = () => {
    toast.error('Vui lòng đăng nhập', 'Bạn cần đăng nhập để thêm sản phẩm vào giỏ hàng.');
    // LoginPage đọc state.from.pathname để quay lại sau khi đăng nhập
    navigate('/login', { state: { from: location } });
  };

  const askToChoose = (product) => {
    toast.error('Vui lòng chọn phiên bản', `${product.name} có nhiều phiên bản, hãy chọn màu / cấu hình trước khi thêm vào giỏ.`);
    if (!location.pathname.startsWith(`/products/${product.id}`)) navigate(`/products/${product.id}`);
  };

  // Thẻ sản phẩm ở vài trang danh sách không biết sản phẩm có biến thể hay không -> hỏi BE
  const needsVariant = async (product) => {
    if (product.hasVariants === true) return true;
    if (product.hasVariants === false) return false;
    try {
      const full = await getProduct(product.id);
      return full.hasVariants === true;
    } catch {
      return false; // không kiểm tra được thì để BE quyết định
    }
  };

  const label = (product, variant, qty) =>
    `${product.name}${variant ? ` (${variant.name})` : ''}${qty > 1 ? ` x${qty}` : ''}`;

  return async (product, qty = 1, variant = null) => {
    if (!variant && (await needsVariant(product))) {
      askToChoose(product);
      return false;
    }

    if (!isAuthenticated) {
      // Khách chưa đăng nhập: lưu giỏ trong sessionStorage, gộp vào tài khoản khi đăng nhập
      const r = addToGuestCart(product, qty, variant);
      if (!r.ok) {
        toast.error('Không thể thêm vào giỏ', r.message);
        return false;
      }
      track('ADD_TO_CART', { productId: product.id });
      toast.success('Đã thêm vào giỏ hàng', label(product, variant, qty));
      return true;
    }
    try {
      // API mỗi lần gọi thêm 1 -> lặp qty lần
      for (let i = 0; i < qty; i++) {
        await addProductToCart(product.id, variant?.id);
      }
      track('ADD_TO_CART', { productId: product.id }); // user tracking
      toast.success('Đã thêm vào giỏ hàng', label(product, variant, qty));
      return true;
    } catch (err) {
      if (err.response?.status === 401) {
        requireLogin(); // token hết hạn và refresh thất bại
      } else if (err.response?.data?.status === VARIANT_REQUIRED) {
        askToChoose(product);
      } else {
        toast.error('Không thể thêm vào giỏ', err.response?.data?.message || 'Vui lòng thử lại.');
      }
      return false;
    }
  };
}
