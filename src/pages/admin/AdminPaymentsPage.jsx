import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { CircleCheck, Clock, CreditCard, Eye, HandCoins, RefreshCw, Search, TriangleAlert, X } from "lucide-react";

import { confirmPayment, getPayments } from "../../service/paymentService";
import { useToast } from "../../context/ToastContext";
import Pagination from "../../components/order/Pagination";
import PaymentBadge from "../../components/payment/PaymentBadge";
import Button from "../../components/Button";
import { formatCurrency, formatDateTime } from "../../utils/format";
import { parseApiError } from "../../utils/apiError";
import { PAYMENT_METHOD_UI, PAYMENT_STATUS_UI, txnCode } from "../../utils/payment";

const card = "rounded-xl border border-gray-200 bg-white shadow-card";
const select =
  "h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-900 outline-none focus:border-green-600 focus:ring-2 focus:ring-green-500/25";

// Thẻ thống kê: mỗi thẻ là 1 bộ lọc (đếm bằng totalElements của trang size=1)
const STATS = [
  { key: "all", label: "Tổng giao dịch", icon: CreditCard, tone: "bg-green-50 text-green-700", filter: {} },
  { key: "ok", label: "Thành công", icon: CircleCheck, tone: "bg-green-50 text-green-700", filter: { status: "PAYMENT_SUCCESS" } },
  { key: "pending", label: "Chờ xử lý", icon: Clock, tone: "bg-amber-50 text-amber-600", filter: { status: "UNPAID" } },
  { key: "cod", label: "COD chờ thu tiền", icon: HandCoins, tone: "bg-sky-50 text-sky-600", filter: { method: "CASH", status: "UNPAID" } },
];

function ConfirmPaymentModal({ payment, loading, onConfirm, onClose }) {
  const [checked, setChecked] = useState(false);
  useEffect(() => setChecked(false), [payment]);
  if (!payment) return null;
  const isCash = payment.paymentMethod === "CASH";

  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center bg-gray-900/40 sm:items-center sm:p-4" onClick={loading ? undefined : onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="pay-confirm-title"
        className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-white p-5 shadow-pop sm:rounded-xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-green-50 text-green-700">
            <CircleCheck size={20} strokeWidth={1.5} />
          </span>
          <div className="flex-1">
            <h2 id="pay-confirm-title" className="text-lg font-semibold text-gray-900">
              Xác nhận thanh toán thủ công
            </h2>
            <p className="mt-1 text-sm text-gray-600">
              Giao dịch sẽ chuyển sang <b>Thành công</b> và hệ thống tạo hóa đơn cho đơn hàng.
            </p>
          </div>
          <button type="button" aria-label="Đóng" onClick={onClose} disabled={loading} className="text-gray-400 hover:text-gray-600">
            <X size={20} />
          </button>
        </div>

        <dl className="mt-4 divide-y divide-gray-100 rounded-lg border border-gray-200 text-sm">
          {[
            ["Mã giao dịch", <span className="font-mono text-xs">{txnCode(payment.paymentId)}</span>],
            ["Đơn hàng", payment.orderId],
            ["Phương thức", PAYMENT_METHOD_UI[payment.paymentMethod]?.full ?? payment.paymentMethod],
            ["Số tiền", <span className="text-base font-bold text-green-700">{formatCurrency(payment.amount ?? 0)}</span>],
          ].map(([k, v]) => (
            <div key={k} className="flex items-center justify-between gap-3 px-3.5 py-2.5">
              <dt className="text-gray-500">{k}</dt>
              <dd className="text-right font-medium text-gray-900">{v}</dd>
            </div>
          ))}
        </dl>

        <label className="mt-4 flex cursor-pointer items-start gap-2 text-sm text-gray-700">
          <input type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)} className="mt-0.5 size-4 accent-green-600" />
          {isCash
            ? "Tôi xác nhận đơn vị vận chuyển đã thu đủ tiền mặt (COD) từ khách."
            : "Tôi đã đối chiếu số tiền với sao kê ngân hàng."}
        </label>

        <div className="mt-4 flex gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-3 text-sm text-gray-800">
          <TriangleAlert size={18} className="mt-0.5 shrink-0 text-amber-500" />
          Hành động này không thể hoàn tác.
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Hủy
          </Button>
          <Button onClick={onConfirm} loading={loading} disabled={!checked}>
            Xác nhận thanh toán
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function AdminPaymentsPage() {
  const toast = useToast();
  const [filters, setFilters] = useState({ method: "", status: "" });
  const [keyword, setKeyword] = useState("");
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [data, setData] = useState(null);
  const [counts, setCounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setData(await getPayments({ ...filters, page, size }));
    } catch (err) {
      setError(parseApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, [filters, page, size]);

  const loadCounts = useCallback(async () => {
    const results = await Promise.allSettled(STATS.map((s) => getPayments({ ...s.filter, size: 1 })));
    const next = {};
    results.forEach((r, i) => {
      if (r.status === "fulfilled") next[STATS[i].key] = r.value.totalElements;
    });
    setCounts(next);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    loadCounts();
  }, [loadCounts]);

  const applyFilter = (next) => {
    setFilters({ method: "", status: "", ...next });
    setPage(0);
  };

  const activeStat = STATS.find(
    (s) => (s.filter.method ?? "") === filters.method && (s.filter.status ?? "") === filters.status,
  )?.key;

  // Tìm nhanh trong trang hiện tại (BE chưa có tham số keyword)
  const rows = useMemo(() => {
    const list = data?.content ?? [];
    const q = keyword.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (p) => p.orderId?.toLowerCase().includes(q) || txnCode(p.paymentId).toLowerCase().includes(q),
    );
  }, [data, keyword]);

  const hasFilter = filters.method || filters.status || keyword;

  const doConfirm = async () => {
    setBusy(true);
    try {
      await confirmPayment(confirming.paymentId);
      toast.success("Đã xác nhận thanh toán", `${confirming.orderId} · ${formatCurrency(confirming.amount ?? 0)}`);
      setConfirming(null);
      load();
      loadCounts();
    } catch (err) {
      toast.error("Không thể xác nhận", parseApiError(err).message);
    } finally {
      setBusy(false);
    }
  };

  const actionCell = (p) =>
    p.status === "UNPAID" ? (
      <Button size="s" onClick={() => setConfirming(p)} className="whitespace-nowrap">
        Xác nhận
      </Button>
    ) : (
      <Link
        to={`/admin/orders/${p.orderId}`}
        aria-label={`Xem đơn ${p.orderId}`}
        className="inline-flex rounded-md p-1.5 text-gray-500 hover:bg-gray-100"
      >
        <Eye size={17} />
      </Link>
    );

  return (
    <div className="mx-auto max-w-[1200px]">
      <h1 className="text-3xl font-bold text-gray-900">Quản lý thanh toán</h1>
      <p className="mt-1 text-sm text-gray-500">Đối soát và xác nhận giao dịch thanh toán của đơn hàng.</p>

      <div className="mt-6 grid grid-cols-2 gap-3 xl:grid-cols-4">
        {STATS.map(({ key, label, icon: Icon, tone, filter }) => (
          <button
            key={key}
            type="button"
            onClick={() => applyFilter(filter)}
            className={`${card} flex items-center gap-3 p-4 text-left transition sm:p-5 ${
              activeStat === key ? "border-green-600 ring-1 ring-green-600" : "hover:border-gray-300"
            }`}
          >
            <span className={`flex size-10 shrink-0 items-center justify-center rounded-lg sm:size-11 ${tone}`}>
              <Icon size={20} strokeWidth={1.5} />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm text-gray-600">{label}</span>
              <span className="block text-2xl font-bold text-gray-900">{counts[key] ?? "—"}</span>
            </span>
          </button>
        ))}
      </div>

      <section className={`${card} mt-5`}>
        <div className="flex flex-wrap items-center gap-3 p-4">
          <label className="flex h-10 min-w-[200px] flex-1 items-center gap-2 rounded-lg border border-gray-300 px-3 focus-within:border-green-600">
            <Search size={16} className="text-gray-400" />
            <input
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Tìm mã giao dịch / mã đơn"
              aria-label="Tìm giao dịch"
              className="min-w-0 flex-1 bg-transparent text-sm outline-none"
            />
          </label>
          <select
            aria-label="Phương thức"
            value={filters.method}
            onChange={(e) => applyFilter({ ...filters, method: e.target.value })}
            className={select}
          >
            <option value="">Phương thức</option>
            {Object.entries(PAYMENT_METHOD_UI).map(([v, m]) => (
              <option key={v} value={v}>{m.full}</option>
            ))}
          </select>
          <select
            aria-label="Trạng thái"
            value={filters.status}
            onChange={(e) => applyFilter({ ...filters, status: e.target.value })}
            className={select}
          >
            <option value="">Trạng thái</option>
            {Object.entries(PAYMENT_STATUS_UI).map(([v, s]) => (
              <option key={v} value={v}>{s.label}</option>
            ))}
          </select>
          {hasFilter && (
            <button
              type="button"
              onClick={() => {
                applyFilter({});
                setKeyword("");
              }}
              className="px-2 text-sm font-medium text-green-700 hover:text-green-800"
            >
              Xóa bộ lọc
            </button>
          )}
        </div>

        {error ? (
          <div className="p-6 text-center">
            <p className="text-red-700">{error}</p>
            <Button className="mt-3" onClick={load}>Thử lại</Button>
          </div>
        ) : loading && !data ? (
          <p className="py-12 text-center text-gray-500">
            <RefreshCw className="mr-2 inline animate-spin" size={18} /> Đang tải...
          </p>
        ) : rows.length === 0 ? (
          <p className="border-t border-gray-200 py-12 text-center text-gray-500">Không có giao dịch phù hợp.</p>
        ) : (
          <>
            {/* Bảng – màn hình rộng */}
            <div className={`hidden overflow-x-auto md:block ${loading ? "opacity-60" : ""}`}>
              <table className="w-full min-w-[780px] text-sm">
                <thead className="border-y border-gray-200 bg-gray-50 text-xs uppercase text-gray-500">
                  <tr>
                    <th className="px-4 py-3 text-left font-medium">Mã giao dịch</th>
                    <th className="px-2.5 py-3 text-left font-medium">Mã đơn</th>
                    <th className="px-2.5 py-3 text-left font-medium">Phương thức</th>
                    <th className="px-2.5 py-3 text-right font-medium">Số tiền</th>
                    <th className="px-2.5 py-3 text-left font-medium">Trạng thái</th>
                    <th className="px-2.5 py-3 text-left font-medium">Thời gian TT</th>
                    <th className="px-4 py-3 text-right font-medium">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {rows.map((p) => {
                    const M = PAYMENT_METHOD_UI[p.paymentMethod];
                    return (
                      <tr key={p.paymentId} className="hover:bg-gray-50">
                        <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-gray-900" title={p.paymentId}>
                          {txnCode(p.paymentId)}
                        </td>
                        <td className="whitespace-nowrap px-2.5 py-3">
                          <Link to={`/admin/orders/${p.orderId}`} className="text-gray-700 hover:text-green-700">
                            {p.orderId}
                          </Link>
                        </td>
                        <td className="whitespace-nowrap px-2.5 py-3 text-gray-700">
                          <span className="inline-flex items-center gap-1.5">
                            {M && <M.icon size={16} strokeWidth={1.5} className="text-gray-500" />}
                            {M?.label ?? p.paymentMethod}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-2.5 py-3 text-right font-semibold text-gray-900">
                          {formatCurrency(p.amount ?? 0)}
                        </td>
                        <td className="px-2.5 py-3">
                          <PaymentBadge status={p.status} />
                        </td>
                        <td className="whitespace-nowrap px-2.5 py-3 text-gray-600">
                          {p.paymentDate ? formatDateTime(p.paymentDate) : "—"}
                        </td>
                        <td className="px-4 py-3 text-right">{actionCell(p)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Thẻ – điện thoại */}
            <ul className={`divide-y divide-gray-100 border-t border-gray-200 md:hidden ${loading ? "opacity-60" : ""}`}>
              {rows.map((p) => (
                <li key={p.paymentId} className="flex items-start justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <p className="font-mono text-xs text-gray-500">{txnCode(p.paymentId)}</p>
                    <Link to={`/admin/orders/${p.orderId}`} className="block truncate text-sm font-semibold text-gray-900">
                      {p.orderId}
                    </Link>
                    <p className="mt-0.5 text-xs text-gray-500">
                      {PAYMENT_METHOD_UI[p.paymentMethod]?.label ?? p.paymentMethod}
                      {p.paymentDate && ` · ${formatDateTime(p.paymentDate)}`}
                    </p>
                    <PaymentBadge status={p.status} className="mt-1.5" />
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-2">
                    <span className="text-sm font-bold text-gray-900">{formatCurrency(p.amount ?? 0)}</span>
                    {actionCell(p)}
                  </div>
                </li>
              ))}
            </ul>
          </>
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
                page={data.number}
                size={size}
                totalElements={data.totalElements}
                totalPages={data.totalPages}
                onChange={setPage}
                unit="giao dịch"
              />
            </div>
          )}
        </div>
      </section>

      <ConfirmPaymentModal
        payment={confirming}
        loading={busy}
        onConfirm={doConfirm}
        onClose={() => setConfirming(null)}
      />
    </div>
  );
}
