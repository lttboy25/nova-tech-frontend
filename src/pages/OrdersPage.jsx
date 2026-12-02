import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Package, RefreshCw, Search } from "lucide-react";

import { cancelOrder, getMyOrders } from "../service/orderService";
import { useToast } from "../context/ToastContext";
import OrderCard from "../components/order/OrderCard";
import Pagination from "../components/order/Pagination";
import ConfirmModal from "../components/order/ConfirmModal";
import Button from "../components/Button";
import { parseApiError } from "../utils/apiError";
import { ORDER_STATUS } from "../utils/order";
import { formatCurrency } from "../utils/format";

const PAGE_SIZE = 5;
const TABS = [{ value: "", label: "Tất cả" }, ...Object.entries(ORDER_STATUS).map(([value, s]) => ({ value, label: s.label }))];

export default function OrdersPage() {
  const toast = useToast();
  const [status, setStatus] = useState("");
  const [keyword, setKeyword] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [data, setData] = useState(null);
  const [counts, setCounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancelling, setCancelling] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setData(await getMyOrders({ status, keyword: search, page, size: PAGE_SIZE }));
    } catch (err) {
      setError(parseApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, [status, search, page]);

  // Số đơn của từng tab: hỏi BE totalElements với size = 1
  const loadCounts = useCallback(async () => {
    const results = await Promise.allSettled(
      TABS.map((tab) => getMyOrders({ status: tab.value, size: 1 })),
    );
    const next = {};
    results.forEach((r, i) => {
      if (r.status === "fulfilled") next[TABS[i].value] = r.value.totalElements;
    });
    setCounts(next);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    loadCounts();
  }, [loadCounts]);

  const changeTab = (value) => {
    setStatus(value);
    setPage(0);
  };

  const submitSearch = (e) => {
    e.preventDefault();
    setSearch(keyword.trim());
    setPage(0);
  };

  const confirmCancel = async () => {
    setBusy(true);
    try {
      await cancelOrder(cancelling.orderId);
      toast.success("Đã hủy đơn hàng", `Đơn ${cancelling.orderId} đã được hủy.`);
      setCancelling(null);
      load();
      loadCounts();
    } catch (err) {
      toast.error("Không thể hủy đơn", parseApiError(err).message);
    } finally {
      setBusy(false);
    }
  };

  const orders = data?.content ?? [];

  return (
    <section className="min-w-0">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-gray-900">Đơn hàng của tôi</h1>
        <form onSubmit={submitSearch} className="flex h-10 w-full items-center gap-2 rounded-lg border border-gray-300 bg-white px-3 sm:w-64">
          <Search size={16} className="text-gray-400" />
          <input
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Tìm theo mã đơn"
            aria-label="Tìm theo mã đơn"
            className="min-w-0 flex-1 bg-transparent text-sm outline-none"
          />
        </form>
      </div>

      <div className="mb-5 flex gap-1 overflow-x-auto border-b border-gray-200">
        {TABS.map((tab) => (
          <button
            key={tab.value}
            type="button"
            onClick={() => changeTab(tab.value)}
            className={`-mb-px whitespace-nowrap border-b-2 px-3 py-2.5 text-sm transition ${
              status === tab.value
                ? "border-green-600 font-semibold text-green-700"
                : "border-transparent text-gray-600 hover:text-gray-900"
            }`}
          >
            {tab.label}
            {counts[tab.value] != null && ` (${counts[tab.value]})`}
          </button>
        ))}
      </div>

      {loading && !data ? (
        <div className="flex items-center justify-center gap-3 py-16 text-gray-500">
          <RefreshCw className="animate-spin" size={20} /> Đang tải đơn hàng...
        </div>
      ) : error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center">
          <p className="text-red-700">{error}</p>
          <Button className="mt-4" onClick={load}>Thử lại</Button>
        </div>
      ) : orders.length === 0 ? (
        <div className="rounded-xl border border-gray-200 bg-white px-6 py-14 text-center shadow-card">
          <Package className="mx-auto text-gray-300" size={48} strokeWidth={1.25} />
          <p className="mt-3 font-medium text-gray-900">Chưa có đơn hàng nào</p>
          <p className="mt-1 text-sm text-gray-500">Các đơn bạn đặt sẽ hiển thị ở đây.</p>
          <Button as={Link} to="/" className="mt-5">Mua sắm ngay</Button>
        </div>
      ) : (
        <div className={`space-y-4 ${loading ? "opacity-60" : ""}`}>
          {orders.map((order) => (
            <OrderCard key={order.orderId} order={order} onCancel={setCancelling} />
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

      <ConfirmModal
        open={Boolean(cancelling)}
        danger
        title="Hủy đơn hàng?"
        confirmLabel="Hủy đơn"
        loading={busy}
        onConfirm={confirmCancel}
        onClose={() => setCancelling(null)}
      >
        Bạn có chắc muốn hủy đơn <b>{cancelling?.orderId}</b>? Thao tác này không thể hoàn tác.
        {cancelling?.paymentStatus === "PAYMENT_SUCCESS" && (
          <span className="mt-2 block font-medium text-gray-900">
            Đơn đã thanh toán: số tiền {formatCurrency(cancelling.totalAmount ?? 0)} sẽ được hoàn về thẻ của bạn.
          </span>
        )}
      </ConfirmModal>
    </section>
  );
}
