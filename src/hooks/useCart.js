import { useCallback, useEffect, useMemo, useState } from "react";
import {
  getCart,
  removeProductFromCart,
  updateCartQuantity,
} from "../service/cartService";

export default function useCart() {
  const [cart, setCart] = useState(null);
  const [selectedIds, setSelectedIds] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");

  // Lấy giỏ hàng từ Backend
  const loadCart = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await getCart();
      const items = data.items ?? [];

      setCart(data);

      // Lần đầu tải: chọn tất cả sản phẩm.
      // Những lần sau: giữ lựa chọn và bỏ ID không còn tồn tại.
      setSelectedIds((previous) =>
        previous === null
          ? items.map((item) => item.cartItemId)
          : previous.filter((id) =>
              items.some((item) => item.cartItemId === id),
            ),
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Không thể tải giỏ hàng. Vui lòng thử lại.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCart();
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
      await removeProductFromCart(item.productId);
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

  return {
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
  };
}
