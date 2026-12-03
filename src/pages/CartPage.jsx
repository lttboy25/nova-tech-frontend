import { useCallback, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Info, RefreshCw, Trash2 } from "lucide-react";

import useCart from "../hooks/useCart";
import CartItem from "../components/cart/CartItem";
import CartSummary from "../components/cart/CartSummary";
import EmptyCart from "../components/cart/EmptyCart";
import RemoveCartItemModal from "../components/cart/RemoveCartItemModal";
import { useToast } from "../context/ToastContext";
import { CHECKOUT_KEY } from "./CheckoutPage";

export default function CartPage() {
  const {
    guest,
    items,
    selectedItems,
    selectedIds,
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
  } = useCart();
  const navigate = useNavigate();

  // Lưu các sản phẩm đã chọn rồi sang trang Thanh toán
  const handleCheckout = () => {
    if (guest) {
      // Khách chưa đăng nhập: đăng nhập xong quay lại giỏ, giỏ tạm được gộp vào tài khoản
      toast.error("Vui lòng đăng nhập để đặt hàng", "Giỏ hàng của bạn sẽ được giữ lại sau khi đăng nhập.");
      navigate("/login", { state: { from: { pathname: "/cart", search: "", hash: "" } } });
      return;
    }
    const cartItemIds = selectedItems.map((item) => item.cartItemId);
    sessionStorage.setItem(CHECKOUT_KEY, JSON.stringify(cartItemIds));
    navigate("/checkout", { state: { cartItemIds } });
  };

  const toast = useToast();
  // Sản phẩm đang chờ xác nhận xóa (mở modal thay cho window.confirm)
  const [pendingRemove, setPendingRemove] = useState(null);
  const [removing, setRemoving] = useState(false);

  const handleRemove = (item) => setPendingRemove(item);
  const closeRemove = useCallback(() => setPendingRemove(null), []);

  const confirmRemove = async () => {
    if (!pendingRemove) return;
    const item = pendingRemove;
    setRemoving(true);
    const ok = await removeItem(item);
    setRemoving(false);
    setPendingRemove(null);
    if (ok) toast.success("Đã xóa khỏi giỏ hàng", item.name);
  };

  // Xóa tất cả sản phẩm đang chọn (mở modal xác nhận với danh sách)
  const [pendingBulk, setPendingBulk] = useState(null);
  const closeBulk = useCallback(() => setPendingBulk(null), []);

  const confirmBulk = async () => {
    if (!pendingBulk) return;
    setRemoving(true);
    const { removed } = await removeItems(pendingBulk);
    setRemoving(false);
    setPendingBulk(null);
    if (removed > 0) toast.success("Đã xóa khỏi giỏ hàng", `${removed} sản phẩm đã được xóa.`);
  };

  const removeModal = (
    <>
      <RemoveCartItemModal item={pendingRemove} loading={removing} onConfirm={confirmRemove} onClose={closeRemove} />
      <RemoveCartItemModal items={pendingBulk} loading={removing} onConfirm={confirmBulk} onClose={closeBulk} />
    </>
  );

  // Trạng thái đang tải lần đầu
  if (loading && items.length === 0) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="flex items-center gap-3 text-gray-500">
          <RefreshCw className="animate-spin" size={22} />
          <span>Đang tải giỏ hàng...</span>
        </div>
      </div>
    );
  }

  // Nếu tải giỏ hàng thất bại và chưa có dữ liệu
  if (error && !items.length) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center">
          <p className="font-medium text-red-700">{error}</p>

          <button
            type="button"
            onClick={loadCart}
            className="mt-4 rounded-lg bg-green-700 px-5 py-2.5
              font-medium text-white transition hover:bg-green-800"
          >
            Thử lại
          </button>
        </div>
      </main>
    );
  }

  // Trạng thái giỏ hàng trống
  if (!items.length) {
    return <EmptyCart />;
  }

  return (
    <main className="mx-auto min-h-[600px] max-w-[1246px] px-4 pb-16 pt-8 sm:px-6 lg:px-0">
      {/* Tiến trình đặt hàng */}
      <div className="mx-auto mb-8 flex max-w-[580px] items-center justify-center">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#15803d]">
          <span className="flex size-8 items-center justify-center rounded-full bg-[#16a34a] text-white">
            1
          </span>
          <span>Giỏ hàng</span>
        </div>

        <div className="mx-3 h-px flex-1 bg-[#dce1e8]" />

        <div className="flex items-center gap-2 text-sm text-[#64748b]">
          <span className="flex size-8 items-center justify-center rounded-full border border-[#d5dae2] bg-white">
            2
          </span>
          <span>Thanh toán</span>
        </div>

        <div className="mx-3 h-px flex-1 bg-[#dce1e8]" />

        <div className="flex items-center gap-2 text-sm text-[#64748b]">
          <span className="flex size-8 items-center justify-center rounded-full border border-[#d5dae2] bg-white">
            3
          </span>
          <span>Hoàn tất</span>
        </div>
      </div>

      <h1 className="mb-5 text-[30px] font-bold leading-tight text-[#111827] sm:text-[34px]">
        Giỏ hàng ({items.length})
      </h1>

      {guest && (
        <div className="mb-4 flex items-start gap-2 rounded-lg border border-blue-100 bg-blue-50 p-3 text-sm text-blue-900">
          <Info size={18} className="mt-0.5 shrink-0 text-blue-600" aria-hidden="true" />
          <p>
            Bạn đang mua hàng khi chưa đăng nhập. Giỏ hàng được lưu tạm trên trình duyệt này và sẽ mất khi đóng trình duyệt.{" "}
            <Link to="/login" state={{ from: { pathname: "/cart", search: "", hash: "" } }} className="font-semibold underline">
              Đăng nhập
            </Link>{" "}
            để lưu giỏ hàng vào tài khoản và đặt hàng.
          </p>
        </div>
      )}

      {error && (
        <p
          role="alert"
          className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700"
        >
          {error}
        </p>
      )}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1.95fr)_minmax(340px,1fr)]">
        {/* Danh sách sản phẩm */}
        <section className="min-w-0 space-y-3">
          <div className="flex min-h-[54px] items-center justify-between rounded-xl border border-[#e2e6eb] bg-white px-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
            <label className="flex cursor-pointer items-center gap-3 text-sm font-medium text-[#111827]">
              <input
                type="checkbox"
                checked={allSelected}
                onChange={toggleAll}
                className="size-[17px] accent-[#16a34a]"
              />
              Chọn tất cả ({items.length})
            </label>

            <div className="flex items-center gap-3">
              <span className="text-xs text-[#64748b] sm:text-sm">
                Đã chọn {selectedItems.length}
              </span>
              <button
                type="button"
                onClick={() => setPendingBulk(selectedItems)}
                disabled={selectedItems.length === 0 || Boolean(busyId)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:text-[#cbd5e1] disabled:hover:bg-transparent"
              >
                <Trash2 size={16} aria-hidden="true" />
                Xóa đã chọn
              </button>
            </div>
          </div>

          {items.map((item) => (
            <CartItem
              key={item.cartItemId}
              item={item}
              selected={selectedIds.includes(item.cartItemId)}
              busy={busyId === item.cartItemId}
              onToggle={() => toggleItem(item.cartItemId)}
              onQuantityChange={(delta) => changeQuantity(item, delta)}
              onRemove={() => handleRemove(item)}
            />
          ))}
        </section>

        {/* Tóm tắt đơn hàng */}
        <div className="min-w-0 lg:sticky lg:top-5">
          <CartSummary
            selectedItems={selectedItems}
            selectedTotal={selectedTotal}
            loading={Boolean(busyId)}
            onCheckout={handleCheckout}
          />
        </div>
      </div>
      {removeModal}
    </main>
  );
}
