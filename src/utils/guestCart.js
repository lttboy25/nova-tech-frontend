/**
 * Giỏ hàng của khách CHƯA đăng nhập (Guest), lưu trong sessionStorage của trình duyệt.
 * - Đóng tab / trình duyệt thì giỏ mất (đúng tính chất "session").
 * - Sau khi đăng nhập, giỏ này được gộp vào giỏ hàng của tài khoản trên server (mergeGuestCart) rồi xóa.
 * File này KHÔNG import service nào để dùng được ở mọi nơi.
 */

const KEY = 'nt_guest_cart';
// Trùng tên sự kiện CART_EVENT trong service/cartService.js -> Header cập nhật số trên biểu tượng giỏ
export const GUEST_CART_EVENT = 'cart:changed';

// Mỗi dòng giỏ = 1 sản phẩm + 1 biến thể (màu, dung lượng...); key dùng làm cartItemId
export const guestKey = (productId, variantId) => `${productId}|${variantId ?? ''}`;

function read() {
  try {
    const list = JSON.parse(sessionStorage.getItem(KEY) || '[]');
    return Array.isArray(list)
      ? list.filter((i) => i && i.productId && i.quantity > 0).map((i) => ({ ...i, key: guestKey(i.productId, i.variantId) }))
      : [];
  } catch {
    return [];
  }
}

function write(items) {
  try {
    if (items.length) sessionStorage.setItem(KEY, JSON.stringify(items.map(({ key, ...rest }) => rest)));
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
 * variant: biến thể đã chọn ({ id, name, price, stock, image }) nếu sản phẩm có biến thể.
 * Trả { ok: true } hoặc { ok: false, message } khi hết hàng / vượt tồn kho.
 */
export function addToGuestCart(product, qty = 1, variant = null) {
  const items = read();
  const id = String(product.id);
  const variantId = variant?.id ? String(variant.id) : null;
  const src = variant ?? product; // giá, tồn kho, ảnh lấy theo biến thể nếu có
  const stock = Number.isFinite(Number(src.stock)) ? Number(src.stock) : Infinity;
  const key = guestKey(id, variantId);
  const existing = items.find((i) => i.key === key);
  const current = existing?.quantity ?? 0;

  if (src.outOfStock || stock <= 0) return { ok: false, message: variant ? `Phiên bản ${variant.name} đã hết hàng.` : 'Sản phẩm đã hết hàng.' };
  if (current + qty > stock) {
    return { ok: false, message: `Chỉ còn ${stock} sản phẩm trong kho (giỏ hàng đang có ${current}).` };
  }

  if (existing) {
    existing.quantity = current + qty;
    existing.stock = stock;
    existing.unitPrice = Number(src.price) || existing.unitPrice;
  } else {
    items.push({
      productId: id,
      variantId,
      variantName: variant?.name ?? null,
      name: product.name,
      unitPrice: Number(src.price) || 0,
      imageUrl: variant?.image ?? product.image ?? product.images?.[0] ?? null,
      brand: product.brand ?? '',
      stock,
      quantity: qty,
    });
  }
  write(items);
  return { ok: true };
}

/** Đổi số lượng (giá trị mới, tối thiểu 1, tối đa tồn kho đã biết). key = guestKey(productId, variantId) */
export function setGuestQuantity(key, quantity) {
  const items = read();
  const item = items.find((i) => i.key === String(key));
  if (!item) return { ok: false, message: 'Sản phẩm không còn trong giỏ.' };
  if (quantity < 1) return { ok: false, message: 'Số lượng tối thiểu là 1.' };
  if (Number.isFinite(item.stock) && quantity > item.stock) {
    return { ok: false, message: `Chỉ còn ${item.stock} sản phẩm trong kho.` };
  }
  item.quantity = quantity;
  write(items);
  return { ok: true };
}

export function removeGuestItem(key) {
  write(read().filter((i) => i.key !== String(key)));
}

export function clearGuestCart() {
  write([]);
}

let merging = null;
/**
 * Gộp giỏ khách vào giỏ tài khoản sau khi đăng nhập.
 * addOne(productId, variantId): hàm thêm 1 sản phẩm vào giỏ server (cartService.addProductToCart).
 * Sản phẩm nào lỗi (hết hàng, ngừng bán, vượt tồn kho) thì bỏ qua và báo lại.
 * Trả { added: số sản phẩm đã thêm, skipped: [tên sản phẩm không thêm được], duplicate }.
 * duplicate = true: lần gọi này chỉ nhập chung vào lần gộp đang chạy (không gộp lại),
 * nơi gọi KHÔNG nên báo lại kết quả, tránh hiện 2 thông báo giống nhau.
 */
export function mergeGuestCart(addOne) {
  // Đang gộp (React StrictMode chạy effect 2 lần / user đổi 2 lần) -> dùng chung kết quả, đánh dấu duplicate
  if (merging) return merging.then((r) => ({ ...r, duplicate: true }));
  const items = read();
  if (!items.length) return Promise.resolve({ added: 0, skipped: [] });

  merging = (async () => {
    let added = 0;
    const skipped = [];
    for (const item of items) {
      let ok = 0;
      for (let k = 0; k < item.quantity; k++) {
        try {
          await addOne(item.productId, item.variantId || undefined);
          ok++;
        } catch {
          break; // hết hàng / ngừng bán -> dừng sản phẩm này
        }
      }
      added += ok;
      if (ok < item.quantity) skipped.push(item.variantName ? `${item.name} (${item.variantName})` : item.name);
    }
    clearGuestCart();
    return { added, skipped, duplicate: false };
  })().finally(() => {
    merging = null;
  });
  return merging;
}
