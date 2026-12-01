import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from './useAuth';
import { useToast } from '../context/ToastContext';
import { addProductToCart } from '../service/cartService';
import { track } from '../utils/tracker';
import { addToGuestCart } from '../utils/guestCart';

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

  return async (product, qty = 1) => {
    if (!isAuthenticated) {
      // Khách chưa đăng nhập: lưu giỏ trong sessionStorage, gộp vào tài khoản khi đăng nhập
      const r = addToGuestCart(product, qty);
      if (!r.ok) {
        toast.error('Không thể thêm vào giỏ', r.message);
        return false;
      }
      track('ADD_TO_CART', { productId: product.id });
      toast.success('Đã thêm vào giỏ hàng', qty > 1 ? `${product.name} (x${qty})` : product.name);
      return true;
    }
    try {
      // API chỉ nhận productId, mỗi lần gọi thêm 1 → lặp qty lần
      for (let i = 0; i < qty; i++) {
        await addProductToCart(product.id);
      }
      track('ADD_TO_CART', { productId: product.id }); // user tracking
      toast.success('Đã thêm vào giỏ hàng', qty > 1 ? `${product.name} (x${qty})` : product.name);
      return true;
    } catch (err) {
      if (err.response?.status === 401) {
        requireLogin(); // token hết hạn và refresh thất bại
      } else {
        toast.error('Không thể thêm vào giỏ', err.response?.data?.message || 'Vui lòng thử lại.');
      }
      return false;
    }
  };
}