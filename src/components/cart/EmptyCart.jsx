import { Link } from "react-router-dom";
import { ShoppingCart } from "lucide-react";

export default function EmptyCart() {
  return (
    <main className="mx-auto flex min-h-[480px] max-w-7xl items-center justify-center px-4 py-12">
      <section className="max-w-md text-center">
        <div className="mx-auto flex size-20 items-center justify-center rounded-full bg-[#e8f9ee]">
          <ShoppingCart size={36} className="text-[#16a34a]" />
        </div>

        <h1 className="mt-6 text-2xl font-bold text-[#111827]">
          Giỏ hàng đang trống
        </h1>

        <p className="mt-3 text-sm leading-6 text-[#64748b]">
          Bạn chưa có sản phẩm nào trong giỏ hàng. Hãy khám phá sản phẩm và chọn
          món đồ phù hợp nhé!
        </p>

        <Link
          to="/"
          className="mt-6 inline-flex items-center justify-center rounded-lg bg-[#16a34a] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#15803d]"
        >
          Tiếp tục mua sắm
        </Link>
      </section>
    </main>
  );
}
