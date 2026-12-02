import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Download, Eye, RefreshCw, Search } from "lucide-react";

import {
  getAdminOrders,
  updateOrderStatus,
  updateOrderStatusBatch,
} from "../../service/orderService";
import { useToast } from "../../context/ToastContext";
import StatusBadge from "../../components/order/StatusBadge";
import Pagination from "../../components/order/Pagination";
import ConfirmModal from "../../components/order/ConfirmModal";
import Button from "../../components/Button";
import { formatCurrency, formatDateTime } from "../../utils/format";
import { parseApiError } from "../../utils/apiError";
import { NEXT_ACTION_LABEL, NEXT_STATUS, ORDER_STATUS, PAYMENT_STATUS } from "../../utils/order";

const STATS = [{ value: "", label: "Tất cả", dot: "bg-green-600" }].concat(
  Object.entries(ORDER_STATUS).map(([value, s]) => ({ value, label: s.label, dot: s.dot })),
);

const input =
  "h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-900 outline-none focus:border-green-600 focus:ring-2 focus:ring-green-500/25";

// Xuất danh sách đang xem ra file CSV (mở được bằng Excel)
function exportCsv(orders) {
  const header = ["Mã đơn", "Khách hàng", "Email", "Ngày đặt", "Số SP", "Tổng tiền", "Thanh toán", "Trạng thái"];
  const rows = orders.map((o) => [
    o.orderId,
    o.customerName ?? "",
    o.customerEmail ?? "",
    formatDateTime(o.orderDate),
    o.itemCount ?? 0,
    o.totalAmount ?? 0,
    PAYMENT_STATUS[o.paymentStatus]?.label ?? "Chưa thanh toán",
    ORDER_STATUS[o.status]?.label ?? o.status,
  ]);
  const csv = [header, ...rows]
    .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
    .join("\n");
  const url = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `don-hang-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function AdminOrdersPage() {
  const toast = useToast();
  const [filters, setFilters] = useState({ status: "", keyword: "", userId: "", fromDate: "", toDate: "" });
  const [keywordInput, setKeywordInput] = useState("");
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [data, setData] = useState(null);
  const [counts, setCounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState([]);
  const [batchStatus, setBatchStatus] = useState("CONFIRMED");
  const [confirmBatch, setConfirmBatch] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [busyBatch, setBusyBatch] = useState(false);

  // Khoảng ngày sai (Từ ngày > Đến ngày) -> báo lỗi, không gọi API
  const dateError =
    filters.fromDate && filters.toDate && filters.fromDate > filters.toDate
      ? "Khoảng ngày không hợp lệ: \"Từ ngày\" phải trước hoặc bằng \"Đến ngày\"."
      : "";

  const load = useCallback(async () => {
    if (filters.fromDate && filters.toDate && filters.fromDate > filters.toDate) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      setData(await getAdminOrders({ ...filters, page, size }));
    } catch (err) {
      setError(parseApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, [filters, page, size]);

  // Số đơn theo từng trạng thái cho các thẻ thống kê
  const loadCounts = useCallback(async () => {
    const results = await Promise.allSettled(
      STATS.map((s) => getAdminOrders({ status: s.value, size: 1 })),
    );
    const next = {};
    results.forEach((r, i) => {
      if (r.status === "fulfilled") next[STATS[i].value] = r.value.totalElements;
    });
    setCounts(next);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    loadCounts();
  }, [loadCounts]);

  // Đổi bộ lọc / trang thì bỏ chọn
  useEffect(() => {
    setSelected([]);
  }, [filters, page, size]);

  const setFilter = (name, value) => {
    setFilters((f) => ({ ...f, [name]: value }));
    setPage(0);
  };

  const orders = data?.content ?? [];
  const allChecked = orders.length > 0 && orders.every((o) => selected.includes(o.orderId));

  const toggle = (orderId) =>
    setSelected((s) => (s.includes(orderId) ? s.filter((x) => x !== orderId) : [...s, orderId]));
  const toggleAll = () => setSelected(allChecked ? [] : orders.map((o) => o.orderId));

  const refresh = () => {
    load();
    loadCounts();
  };

  // Chuyển 1 đơn sang bước kế tiếp
  const advance = async (order) => {
    const next = NEXT_STATUS[order.status];
    setBusyId(order.orderId);
    try {
      await updateOrderStatus(order.orderId, next);
      toast.success("Đã cập nhật đơn hàng", `${order.orderId} → ${ORDER_STATUS[next].label}`);
      refresh();
    } catch (err) {
      toast.error("Không thể cập nhật", parseApiError(err).message);
    } finally {
      setBusyId(null);
    }
  };

  const applyBatch = async () => {
    setBusyBatch(true);
    try {
      await updateOrderStatusBatch(selected, batchStatus);
      toast.success("Đã cập nhật hàng loạt", `${selected.length} đơn → ${ORDER_STATUS[batchStatus].label}`);
      setConfirmBatch(false);
      setSelected([]);
      refresh();
    } catch (err) {
      setConfirmBatch(false);
      toast.error("Không thể cập nhật", parseApiError(err).message);
    } finally {
      setBusyBatch(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1200px]">
      <h1 className="text-3xl font-bold text-gray-900">Quản lý đơn hàng</h1>
      <p className="mt-1 text-sm text-gray-500">Theo dõi và xử lý đơn hàng của khách.</p>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        {STATS.map((s) => (
          <button
            key={s.value}
            type="button"
            onClick={() => setFilter("status", s.value)}
            className={`rounded-xl border bg-white p-4 text-left shadow-card transition ${
              filters.status === s.value ? "border-green-600 ring-1 ring-green-600" : "border-gray-200 hover:border-gray-300"
            }`}
          >
            <span className="flex items-center gap-2 text-sm text-gray-600">
              <span className={`size-2 rounded-full ${s.dot}`} />
              {s.label}
            </span>
            <span className="mt-1 block text-2xl font-bold text-gray-900">{counts[s.value] ?? "—"}</span>
          </button>
        ))}
      </div>

      <section className="mt-5 rounded-xl border border-gray-200 bg-white shadow-card">
        <div className="flex flex-wrap items-center gap-3 p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setFilter("keyword", keywordInput.trim());
            }}
            className="flex h-10 min-w-[220px] flex-1 items-center gap-2 rounded-lg border border-gray-300 px-3"
          >
            <Search size={16} className="text-gray-400" />
            <input
              value={keywordInput}
              onChange={(e) => setKeywordInput(e.target.value)}
              placeholder="Tìm mã đơn, tên hoặc email khách"
              aria-label="Tìm đơn hàng"
              className="min-w-0 flex-1 bg-transparent text-sm outline-none"
            />
          </form>
          <input
            type="text"
            aria-label="Lọc theo User ID"
            value={filters.userId}
            onChange={(e) => setFilter("userId", e.target.value.trim())}
            placeholder="User ID (UUID)"
            title="Lọc đơn theo UUID người dùng"
            className={`${input} w-44`}
          />
          <input
            type="date"
            aria-label="Từ ngày"
            value={filters.fromDate}
            max={filters.toDate || undefined}
            onChange={(e) => setFilter("fromDate", e.target.value)}
            className={input}
          />
          <span className="text-gray-400">–</span>
          <input
            type="date"
            aria-label="Đến ngày"
            value={filters.toDate}
            min={filters.fromDate || undefined}
            onChange={(e) => setFilter("toDate", e.target.value)}
            className={input}
          />
          <select
            aria-label="Trạng thái"
            value={filters.status}
            onChange={(e) => setFilter("status", e.target.value)}
            className={input}
          >
            <option value="">Tất cả trạng thái</option>
            {Object.entries(ORDER_STATUS).map(([value, s]) => (
              <option key={value} value={value}>{s.label}</option>
            ))}
          </select>
          <Button variant="secondary" icon={Download} disabled={!orders.length} onClick={() => exportCsv(orders)}>
            Xuất Excel
          </Button>
          {dateError && (
            <p role="alert" className="basis-full text-sm text-red-600">
              {dateError}
            </p>
          )}
        </div>

        {selected.length > 0 && (
          <div className="mx-4 mb-3 flex flex-wrap items-center gap-3 rounded-lg border border-green-200 bg-green-50 px-4 py-2.5 text-sm">
            <span className="font-medium text-gray-900">Đã chọn {selected.length}</span>
            <span className="text-gray-600">Chuyển sang:</span>
            <select
              aria-label="Trạng thái mới"
              value={batchStatus}
              onChange={(e) => setBatchStatus(e.target.value)}
              className="h-8 rounded-lg border border-gray-300 bg-white px-2 text-sm"
            >
              {Object.values(NEXT_STATUS).map((value) => (
                <option key={value} value={value}>{ORDER_STATUS[value].label}</option>
              ))}
            </select>
            <Button size="s" onClick={() => setConfirmBatch(true)}>Áp dụng</Button>
            <button type="button" onClick={() => setSelected([])} className="ml-auto text-gray-600 hover:text-gray-900">
              Bỏ chọn
            </button>
          </div>
        )}

        {error ? (
          <div className="p-6 text-center">
            <p className="text-red-700">{error}</p>
            <Button className="mt-3" onClick={load}>Thử lại</Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className={`w-full min-w-[860px] text-sm ${loading ? "opacity-60" : ""}`}>
              <thead className="border-y border-gray-200 bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="w-10 px-3 py-3">
                    <input
                      type="checkbox"
                      aria-label="Chọn tất cả"
                      checked={allChecked}
                      onChange={toggleAll}
                      className="size-4 accent-green-600"
                    />
                  </th>
                  <th className="px-2.5 py-3 text-left font-medium">Mã đơn</th>
                  <th className="px-2.5 py-3 text-left font-medium">Khách hàng</th>
                  <th className="px-2.5 py-3 text-left font-medium">Ngày đặt</th>
                  <th className="px-2.5 py-3 text-center font-medium">SP</th>
                  <th className="px-2.5 py-3 text-right font-medium">Tổng tiền</th>
                  <th className="px-2.5 py-3 text-left font-medium">Thanh toán</th>
                  <th className="px-2.5 py-3 text-left font-medium">Trạng thái</th>
                  <th className="px-3 py-3 text-right font-medium">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {loading && !data ? (
                  <tr>
                    <td colSpan={9} className="py-12 text-center text-gray-500">
                      <RefreshCw className="mr-2 inline animate-spin" size={18} /> Đang tải...
                    </td>
                  </tr>
                ) : orders.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-12 text-center text-gray-500">Không có đơn hàng phù hợp.</td>
                  </tr>
                ) : (
                  orders.map((o) => {
                    const checked = selected.includes(o.orderId);
                    const next = NEXT_STATUS[o.status];
                    return (
                      <tr key={o.orderId} className={checked ? "bg-green-50/60" : "hover:bg-gray-50"}>
                        <td className="px-3 py-3 text-center">
                          <input
                            type="checkbox"
                            aria-label={`Chọn ${o.orderId}`}
                            checked={checked}
                            onChange={() => toggle(o.orderId)}
                            className="size-4 accent-green-600"
                          />
                        </td>
                        <td className="whitespace-nowrap px-2.5 py-3">
                          <Link to={`/admin/orders/${o.orderId}`} className="font-semibold text-gray-900 hover:text-green-700">
                            {o.orderId}
                          </Link>
                        </td>
                        <td className="px-2.5 py-3">
                          <span className="block max-w-[136px] truncate text-gray-900">{o.customerName || "—"}</span>
                          <span className="block max-w-[136px] truncate text-xs text-gray-500">{o.customerEmail}</span>
                        </td>
                        <td className="px-2.5 py-3 text-gray-600">
                          {formatDateTime(o.orderDate).split(" ")[0]}
                          <span className="block text-xs text-gray-500">{formatDateTime(o.orderDate).split(" ")[1]}</span>
                        </td>
                        <td className="px-2.5 py-3 text-center text-gray-600">{o.itemCount ?? 0}</td>
                        <td className="whitespace-nowrap px-2.5 py-3 text-right font-semibold text-gray-900">
                          {formatCurrency(o.totalAmount ?? 0)}
                        </td>
                        <td className="px-2.5 py-3">
                          <StatusBadge kind="payment" status={o.paymentStatus ?? "UNPAID"} />
                        </td>
                        <td className="px-2.5 py-3">
                          <StatusBadge status={o.status} />
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex items-center justify-end gap-2">
                            {next && (
                              <Button
                                size="s"
                                variant={o.status === "PENDING" ? "primary" : "secondary"}
                                loading={busyId === o.orderId}
                                className="whitespace-nowrap"
                                onClick={() => advance(o)}
                              >
                                {NEXT_ACTION_LABEL[o.status]}
                              </Button>
                            )}
                            {/* Luôn có nút xem chi tiết, ở mọi trạng thái */}
                            <Link
                              to={`/admin/orders/${o.orderId}`}
                              aria-label={`Xem ${o.orderId}`}
                              title="Xem chi tiết đơn hàng"
                              className="rounded-md p-1.5 text-gray-500 hover:bg-gray-100 hover:text-gray-900"
                            >
                              <Eye size={17} />
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 px-4 pb-4">
          <label className="flex items-center gap-2 pt-4 text-sm text-gray-600">
            Số dòng/trang
            <select
              value={size}
              onChange={(e) => {
                setSize(Number(e.target.value));
                setPage(0);
              }}
              className="h-8 rounded-lg border border-gray-300 bg-white px-2"
            >
              {[10, 20, 50].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
          {data && (
            <div className="flex-1">
              <Pagination
                page={data.number ?? page}
                size={size}
                totalElements={data.totalElements}
                totalPages={data.totalPages}
                onChange={setPage}
              />
            </div>
          )}
        </div>
      </section>

      <ConfirmModal
        open={confirmBatch}
        title="Cập nhật trạng thái hàng loạt?"
        confirmLabel="Áp dụng"
        loading={busyBatch}
        onConfirm={applyBatch}
        onClose={() => setConfirmBatch(false)}
      >
        Chuyển {selected.length} đơn đã chọn sang <b>{ORDER_STATUS[batchStatus].label}</b>. Đơn nào không
        được phép chuyển (sai thứ tự) thì cả lượt sẽ bị từ chối.
      </ConfirmModal>
    </div>
  );
}
