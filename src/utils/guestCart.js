/**
 * Giỏ hàng của khách CHƯA đăng nhập (Guest), lưu trong sessionStorage của trình duyệt.
 * - Đóng tab / trình duyệt thì giỏ mất (đúng tính chất "session").
 * - Sau khi đăng nhập, giỏ này được gộp vào giỏ hàng của tài khoản trên server (mergeGuestCart) rồi xóa.
 * File này KHÔNG import service nào để dùng được ở mọi nơi.
 */

const KEY = 'nt_guest_cart';
// Trùng tên sự kiện CART_EVENT trong service/cartService.js -> Header cập nhật số trên biểu tượng giỏ
export const GUEST_CART_EVENT = 'cart:changed';

function read() {
  try {
    const list = JSON.parse(sessionStorage.getItem(KEY) || '[]');
    return Array.isArray(list) ? list.filter((i) => i && i.productId && i.quantity > 0) : [];
  } catch {
    return [];
  }
}

function write(items) {
  try {
    if (items.length) sessionStorage.setItem(KEY, JSON.stringify(items));
    else sessionStorage.removeItem(KEY);
  } catch {
    /* trình duyệt chặn storage -> bỏ qua */
  }
  window.dispatchEvent(new CustomEvent(GUEST_CART_EVENT, { detail: { guest: true } }));
}

export const getGuestCart = () => read();

export const guestCartCount = () => read().reduce((n, i) => n + i.quantity, 0);

/**
 * Thêm sản phẩm (object đã chuẩn hóa từ productApi: id, name, price, stock, image, brand).
 * Trả { ok: true } hoặc { ok: false, message } khi hết hàng / vượt tồn kho.
 */
export function addToGuestCart(product, qty = 1) {
  const items = read();
  const id = String(product.id);
  const stock = Number.isFinite(Number(product.stock)) ? Number(product.stock) : Infinity;
  const existing = items.find((i) => i.productId === id);
  const current = existing?.quantity ?? 0;

  if (product.outOfStock || stock <= 0) return { ok: false, message: 'Sản phẩm đã hết hàng.' };
  if (current + qty > stock) {
    return { ok: false, message: `Chỉ còn ${stock} sản phẩm trong kho (giỏ hàng đang có ${current}).` };
  }

  if (existing) {
    existing.quantity = current + qty;
    existing.stock = stock;
    existing.unitPrice = Number(product.price) || existing.unitPrice;
  } else {
    items.push({
      productId: id,
      name: product.name,
      unitPrice: Number(product.price) || 0,
      imageUrl: product.image ?? product.images?.[0] ?? null,
      brand: product.brand ?? '',
      stock,
      quantity: qty,
    });
  }
  write(items);
  return { ok: true };
}

/** Đổi số lượng (giá trị mới, tối thiểu 1, tối đa tồn kho đã biết). */
export function setGuestQuantity(productId, quantity) {
  const items = read();
  const item = items.find((i) => i.productId === String(productId));
  if (!item) return { ok: false, message: 'Sản phẩm không còn trong giỏ.' };
  if (quantity < 1) return { ok: false, message: 'Số lượng tối thiểu là 1.' };
  if (Number.isFinite(item.stock) && quantity > item.stock) {
    return { ok: false, message: `Chỉ còn ${item.stock} sản phẩm trong kho.` };
  }
  item.quantity = quantity;
  write(items);
  return { ok: true };
}

export function removeGuestItem(productId) {
  write(read().filter((i) => i.productId !== String(productId)));
}

export function clearGuestCart() {
  write([]);
}

let merging = null;
/**
 * Gộp giỏ khách vào giỏ tài khoản sau khi đăng nhập.
 * addOne(productId): hàm thêm 1 sản phẩm vào giỏ server (cartService.addProductToCart).
 * Sản phẩm nào lỗi (hết hàng, ngừng bán, vượt tồn kho) thì bỏ qua và báo lại.
 * Trả { added: số sản phẩm đã thêm, skipped: [tên sản phẩm không thêm được] }.
 */
export function mergeGuestCart(addOne) {
  if (merging) return merging; // tránh gộp 2 lần (React StrictMode chạy effect 2 lần)
  const items = read();
  if (!items.length) return Promise.resolve({ added: 0, skipped: [] });

  merging = (async () => {
    let added = 0;
    const skipped = [];
    for (const item of items) {
      let ok = 0;
      for (let k = 0; k < item.quantity; k++) {
        try {
          await addOne(item.productId);
          ok++;
        } catch {
          break; // hết hàng / ngừng bán -> dừng sản phẩm này
        }
      }
      added += ok;
      if (ok < item.quantity) skipped.push(item.name);
    }
    clearGuestCart();
    return { added, skipped };
  })().finally(() => {
    merging = null;
  });
  return merging;
}
