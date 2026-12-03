import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  clearCart,
  getCart,
  removeProductFromCart,
  updateCartQuantity,
} from "../service/cartService";
import { useAuth } from "./useAuth";
import {
  GUEST_CART_EVENT,
  getGuestCart,
  removeGuestItem,
  setGuestQuantity,
} from "../utils/guestCart";

// Giỏ khách (sessionStorage) -> cùng dạng dữ liệu với giỏ từ BE; cartItemId = key (sản phẩm + biến thể)
const guestCartData = () => ({
  items: getGuestCart().map((i) => ({ ...i, cartItemId: i.key, subtotal: i.unitPrice * i.quantity })),
});

export default function useCart() {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const guest = !authLoading && !isAuthenticated;
  const [cart, setCart] = useState(null);
  const [selectedIds, setSelectedIds] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");
  const knownIds = useRef(new Set()); // dòng giỏ đã thấy; dòng mới xuất hiện (vừa thêm / vừa gộp giỏ khách) thì tự chọn

  // Lấy giỏ hàng từ Backend
  const loadCart = useCallback(async () => {
    if (authLoading) return; // chờ biết đã đăng nhập hay chưa (giữ trạng thái "đang tải")
    setLoading(true);
    setError("");

    try {
      const data = guest ? guestCartData() : await getCart();
      const items = data.items ?? [];

      setCart(data);

      // Lần đầu tải: chọn tất cả sản phẩm.
      // Những lần sau: giữ lựa chọn và bỏ ID không còn tồn tại.
      const fresh = items.map((item) => item.cartItemId).filter((id) => !knownIds.current.has(id));
      items.forEach((item) => knownIds.current.add(item.cartItemId));
      setSelectedIds((previous) =>
        previous === null
          ? items.map((item) => item.cartItemId)
          : [
              ...previous.filter((id) => items.some((item) => item.cartItemId === id)),
              ...fresh.filter((id) => !previous.includes(id)),
            ],
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Không thể tải giỏ hàng. Vui lòng thử lại.",
      );
    } finally {
      setLoading(false);
    }
  }, [guest, authLoading]);

  useEffect(() => {
    loadCart();
  }, [loadCart]);

  // Giỏ khách đổi (thêm từ tab khác / vừa gộp vào tài khoản sau đăng nhập) -> tải lại
  useEffect(() => {
    const onGuestChange = (e) => { if (e.detail?.guest) loadCart(); };
    window.addEventListener(GUEST_CART_EVENT, onGuestChange);
    return () => window.removeEventListener(GUEST_CART_EVENT, onGuestChange);
  }, [loadCart]);

  const items = cart?.items ?? [];

  // Danh sách sản phẩm được chọn
  const selectedItems = useMemo(
    () => items.filter((item) => selectedIds?.includes(item.cartItemId)),
    [items, selectedIds],
  );

  // Tổng tiền chỉ tính những sản phẩm được chọn
  const selectedTotal = useMemo(
    () =>
      selectedItems.reduce(
        (total, item) => total + Number(item.unitPrice) * item.quantity,
        0,
      ),
    [selectedItems],
  );

  const allSelected = items.length > 0 && selectedItems.length === items.length;

  // Chọn hoặc bỏ chọn một sản phẩm
  const toggleItem = (cartItemId) => {
    setSelectedIds((previous) => {
      const current = previous ?? items.map((item) => item.cartItemId);

      return current.includes(cartItemId)
        ? current.filter((id) => id !== cartItemId)
        : [...current, cartItemId];
    });
  };

  // Chọn tất cả hoặc bỏ chọn tất cả
  const toggleAll = () => {
    setSelectedIds(allSelected ? [] : items.map((item) => item.cartItemId));
  };

  // quantity trong API là số lượng mới của CartItem.
  const changeQuantity = async (item, delta) => {
    const nextQuantity = item.quantity + delta;

    if (nextQuantity < 1) return;

    setBusyId(item.cartItemId);
    setError("");

    try {
      if (guest) {
        const r = setGuestQuantity(item.cartItemId, nextQuantity);
        if (!r.ok) setError(r.message);
        return;
      }
      await updateCartQuantity(item.cartItemId, nextQuantity);
      await loadCart();
    } catch (err) {
      setError(
        err.response?.data?.message || "Không thể cập nhật số lượng sản phẩm.",
      );
    } finally {
      setBusyId(null);
    }
  };

  // Xóa sản phẩm khỏi giỏ hàng
  const removeItem = async (item) => {
    setBusyId(item.cartItemId);
    setError("");

    try {
      if (guest) {
        removeGuestItem(item.cartItemId);
        return true;
      }
      await removeProductFromCart(item.productId, item.variantId);
      await loadCart();
      return true;
    } catch (err) {
      setError(
        err.response?.data?.message || "Không thể xóa sản phẩm khỏi giỏ hàng.",
      );
      return false;
    } finally {
      setBusyId(null);
    }
  };

  // Xóa nhiều sản phẩm (các sản phẩm đang chọn). Chọn hết -> xóa cả giỏ bằng 1 lần gọi API.
  // Trả { removed, failed }: số dòng đã xóa / không xóa được.
  const removeItems = async (list) => {
    if (!list.length) return { removed: 0, failed: 0 };
    setBusyId("bulk");
    setError("");
    let removed = 0;
    let failed = 0;

    try {
      if (guest) {
        list.forEach((item) => removeGuestItem(item.cartItemId));
        return { removed: list.length, failed: 0 };
      }
      if (list.length === items.length) {
        await clearCart();
        removed = list.length;
      } else {
        for (const item of list) {
          try {
            await removeProductFromCart(item.productId, item.variantId);
            removed++;
          } catch {
            failed++;
          }
        }
      }
      if (failed) setError(`Không xóa được ${failed} sản phẩm. Vui lòng thử lại.`);
    } catch (err) {
      failed = list.length - removed;
      setError(err.response?.data?.message || "Không thể xóa các sản phẩm đã chọn.");
    } finally {
      if (!guest) await loadCart();
      setBusyId(null);
    }
    return { removed, failed };
  };

  return {
    guest,
    items,
    selectedItems,
    selectedIds: selectedIds ?? items.map((item) => item.cartItemId),
    selectedTotal,
    allSelected,
    loading,
    busyId,
    error,
    loadCart,
    toggleItem,
    toggleAll,
    changeQuantity,
    removeItem,
    removeItems,
  };
}
