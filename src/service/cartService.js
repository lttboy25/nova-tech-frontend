import api from "./api";

export const getCart = async () => {
  const response = await api.get("/cart");
  return response.data;
};

export const addProductToCart = async (productId) => {
  const response = await api.put(`/cart/product/${productId}`);
  return response.data;
};

export const removeProductFromCart = async (productId) => {
  const response = await api.delete(`/cart/product/${productId}`);
  return response.data;
};

// quantity là độ thay đổi: +1 hoặc -1
export const updateCartQuantity = async (cartItemId, quantity) => {
  const response = await api.patch("/cart", null, {
    params: { cartItem: cartItemId, quantity },
  });
  return response.data;
};
