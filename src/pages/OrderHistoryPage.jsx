import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { History, RefreshCw } from "lucide-react";

import { getOrderHistory } from "../service/orderService";
import OrderCard from "../components/order/OrderCard";
import Pagination from "../components/order/Pagination";
import Button from "../components/Button";
import { parseApiError } from "../utils/apiError";

const PAGE_SIZE = 5;

// Lịch sử mua hàng = các đơn đã giao thành công
export default function OrderHistoryPage() {
  const [page, setPage] = useState(0);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setData(await getOrderHistory({ page, size: PAGE_SIZE }));
    } catch (err) {
      setError(parseApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    load();
  }, [load]);

  const orders = data?.content ?? [];

  return (
    <section className="min-w-0">
      <h1 className="text-2xl font-bold text-gray-900">Lịch sử mua hàng</h1>
      <p className="mb-5 mt-1 text-sm text-gray-500">Các đơn hàng đã giao thành công.</p>

      {loading && !data ? (
        <div className="flex items-center justify-center gap-3 py-16 text-gray-500">
          <RefreshCw className="animate-spin" size={20} /> Đang tải...
        </div>
      ) : error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center">
          <p className="text-red-700">{error}</p>
          <Button className="mt-4" onClick={load}>Thử lại</Button>
        </div>
      ) : orders.length === 0 ? (
        <div className="rounded-xl border border-gray-200 bg-white px-6 py-14 text-center shadow-card">
          <History className="mx-auto text-gray-300" size={48} strokeWidth={1.25} />
          <p className="mt-3 font-medium text-gray-900">Chưa có đơn hàng hoàn tất</p>
          <Button as={Link} to="/orders" variant="secondary" className="mt-5">Xem đơn đang xử lý</Button>
        </div>
      ) : (
        <div className={`space-y-4 ${loading ? "opacity-60" : ""}`}>
          {orders.map((order) => (
            <OrderCard
              key={order.orderId}
              order={order}
              extraAction={
                <Link
                  to={`/orders/${order.orderId}/receipt`}
                  className="rounded-lg bg-green-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-green-700"
                >
                  Hóa đơn
                </Link>
              }
            />
          ))}
          <Pagination
            page={data.number ?? page}
            size={PAGE_SIZE}
            totalElements={data.totalElements}
            totalPages={data.totalPages}
            onChange={setPage}
          />
        </div>
      )}
    </section>
  );
}
