import { unwrapResponse } from "./unwrapResponse";
import api from "./api";

export const getCart = async () => {
  const response = await api.get("/cart");
  return unwrapResponse(response);
};

export const addProductToCart = async (productId) => {
  const response = await api.put(`/cart/product/${productId}`);
  return unwrapResponse(response);
};

export const removeProductFromCart = async (productId) => {
  const response = await api.delete(`/cart/product/${productId}`);
  return unwrapResponse(response);
};

// quantity là độ thay đổi: +1 hoặc -1
export const updateCartQuantity = async (cartItemId, quantity) => {
  const response = await api.patch("/cart", null, {
    params: { cartItem: cartItemId, quantity },
  });
  return unwrapResponse(response);
};

export const clearCart = async () => {
  const response = await api.delete("/cart");
  return unwrapResponse(response);
};
