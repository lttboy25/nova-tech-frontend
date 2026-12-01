import { unwrapResponse } from "./unwrapResponse";
import api from "./axiosClient";

// Phát sự kiện mỗi khi giỏ hàng thay đổi để Header cập nhật số trên biểu tượng giỏ hàng
export const CART_EVENT = "cart:changed";
const notify = (data) => {
  window.dispatchEvent(new CustomEvent(CART_EVENT, { detail: data }));
  return data;
};

export const getCart = async () => {
  const response = await api.get("/cart");
  return unwrapResponse(response);
};

// variantId: bắt buộc với sản phẩm có biến thể (màu, dung lượng...)
export const addProductToCart = async (productId, variantId) => {
  const response = await api.put(`/cart/product/${productId}`, null, {
    params: variantId ? { variantId } : undefined,
  });
  return notify(unwrapResponse(response));
};

export const removeProductFromCart = async (productId, variantId) => {
  const response = await api.delete(`/cart/product/${productId}`, {
    params: variantId ? { variantId } : undefined,
  });
  return notify(unwrapResponse(response));
};

// quantity là độ thay đổi: +1 hoặc -1
export const updateCartQuantity = async (cartItemId, quantity) => {
  const response = await api.patch("/cart", null, {
    params: { cartItem: cartItemId, quantity },
  });
  return notify(unwrapResponse(response));
};

export const clearCart = async () => {
  const response = await api.delete("/cart");
  return notify(unwrapResponse(response));
};
