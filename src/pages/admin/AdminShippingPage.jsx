import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Eye, Pencil, RefreshCw, Search } from "lucide-react";

import { getShippings } from "../../service/shippingService";
import Pagination from "../../components/order/Pagination";
import PaymentBadge from "../../components/payment/PaymentBadge";
import Button from "../../components/Button";
import { formatCurrency } from "../../utils/format";
import { parseApiError } from "../../utils/apiError";
import { SHIPPING_METHOD, formatDate } from "../../utils/order";
import { SHIPPING_STATUS } from "../../utils/shipping";

const card = "rounded-xl border border-gray-200 bg-white shadow-card";
const select =
  "h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-900 outline-none focus:border-green-600 focus:ring-2 focus:ring-green-500/25";

const STATUS_KEYS = Object.keys(SHIPPING_STATUS);

export default function AdminShippingPage() {
  const [status, setStatus] = useState("");
  const [keyword, setKeyword] = useState("");
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [data, setData] = useState(null);
  const [counts, setCounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setData(await getShippings({ status, page, size }));
    } catch (err) {
      setError(parseApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, [status, page, size]);

  const loadCounts = useCallback(async () => {
    const results = await Promise.allSettled(STATUS_KEYS.map((s) => getShippings({ status: s, size: 1 })));
    const next = {};
    results.forEach((r, i) => {
      if (r.status === "fulfilled") next[STATUS_KEYS[i]] = r.value.totalElements;
    });
    setCounts(next);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    loadCounts();
  }, [loadCounts]);

  const chooseStatus = (s) => {
    setStatus((cur) => (cur === s ? "" : s));
    setPage(0);
  };

  // Tìm nhanh trong trang hiện tại (BE chưa hỗ trợ keyword)
  const rows = useMemo(() => {
    const list = data?.content ?? [];
    const q = keyword.trim().toLowerCase();
    if (!q) return list;
    return list.filter((s) =>
      [s.trackingNumber, s.orderId, s.recipientName, s.recipientPhone].some((v) => v?.toLowerCase().includes(q)),
    );
  }, [data, keyword]);

  const detailLink = (s) => `/admin/shipping/${s.orderId}`;

  return (
    <div className="mx-auto max-w-[1200px]">
      <h1 className="text-3xl font-bold text-gray-900">Quản lý giao hàng</h1>
      <p className="mt-1 text-sm text-gray-500">Theo dõi vận đơn và cập nhật trạng thái giao hàng.</p>

      <div className="mt-6 grid grid-cols-2 gap-3 xl:grid-cols-4">
        {STATUS_KEYS.map((s) => {
          const info = SHIPPING_STATUS[s];
          const active = status === s;
          return (
            <button
              key={s}
              type="button"
              onClick={() => chooseStatus(s)}
              aria-pressed={active}
              className={`${card} p-4 text-left transition sm:p-5 ${
                active ? "border-green-600 bg-green-50/50 ring-1 ring-green-600" : "hover:border-gray-300"
              }`}
            >
              <span className="flex items-center gap-2 text-sm text-gray-600">
                <span className={`size-2 rounded-full ${info.dot}`} />
                <span className="truncate">
                  {info.label} <span className="hidden text-gray-400 sm:inline">({s})</span>
                </span>
              </span>
              <span className="mt-1 block text-2xl font-bold text-gray-900">{counts[s] ?? "—"}</span>
            </button>
          );
        })}
      </div>

      <section className={`${card} mt-5`}>
        <div className="flex flex-wrap items-center gap-3 p-4">
          <label className="flex h-10 min-w-[200px] flex-1 items-center gap-2 rounded-lg border border-gray-300 px-3 focus-within:border-green-600">
            <Search size={16} className="text-gray-400" />
            <input
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Tìm mã vận đơn, mã đơn, người nhận"
              aria-label="Tìm vận đơn"
              className="min-w-0 flex-1 bg-transparent text-sm outline-none"
            />
          </label>
          <select
            aria-label="Trạng thái"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(0);
            }}
            className={select}
          >
            <option value="">Tất cả trạng thái</option>
            {STATUS_KEYS.map((s) => (
              <option key={s} value={s}>{SHIPPING_STATUS[s].label}</option>
            ))}
          </select>
          {(status || keyword) && (
            <button
              type="button"
              onClick={() => {
                setStatus("");
                setKeyword("");
                setPage(0);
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
          <p className="border-t border-gray-200 py-12 text-center text-gray-500">Không có vận đơn phù hợp.</p>
        ) : (
          <>
            <div className={`hidden overflow-x-auto md:block ${loading ? "opacity-60" : ""}`}>
              <table className="w-full min-w-[960px] text-sm">
                <thead className="border-y border-gray-200 bg-gray-50 text-xs uppercase text-gray-500">
                  <tr>
                    <th className="px-4 py-3 text-left font-medium">Mã vận đơn</th>
                    <th className="px-2.5 py-3 text-left font-medium">Mã đơn</th>
                    <th className="px-2.5 py-3 text-left font-medium">Người nhận</th>
                    <th className="px-2.5 py-3 text-left font-medium">Địa chỉ</th>
                    <th className="px-2.5 py-3 text-left font-medium">Hình thức</th>
                    <th className="px-2.5 py-3 text-right font-medium">Phí ship</th>
                    <th className="px-2.5 py-3 text-left font-medium">Dự kiến</th>
                    <th className="px-2.5 py-3 text-left font-medium">Giao thực tế</th>
                    <th className="px-2.5 py-3 text-left font-medium">Trạng thái</th>
                    <th className="px-4 py-3 text-right font-medium">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {rows.map((s) => (
                    <tr key={s.shippingId} className="hover:bg-gray-50">
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-gray-900">{s.trackingNumber || "—"}</td>
                      <td className="whitespace-nowrap px-2.5 py-3">
                        <Link to={`/admin/orders/${s.orderId}`} className="text-gray-700 hover:text-green-700">
                          {s.orderId}
                        </Link>
                      </td>
                      <td className="px-2.5 py-3 font-medium text-gray-900">
                        <span className="block max-w-[140px] truncate">{s.recipientName}</span>
                      </td>
                      <td className="px-2.5 py-3 text-gray-600">
                        <span className="block max-w-[180px] truncate" title={s.shippingAddress}>{s.shippingAddress}</span>
                      </td>
                      <td className="whitespace-nowrap px-2.5 py-3 text-gray-600">
                        {SHIPPING_METHOD[s.shippingMethod]?.label ?? s.shippingMethod}
                      </td>
                      <td className="whitespace-nowrap px-2.5 py-3 text-right font-medium text-gray-900">
                        {formatCurrency(s.shippingFee ?? 0)}
                      </td>
                      <td className="whitespace-nowrap px-2.5 py-3 text-gray-600">{formatDate(s.estimatedDeliveryDate) || "—"}</td>
                      <td className="whitespace-nowrap px-2.5 py-3 text-gray-600">{formatDate(s.actualDeliveryDate) || "—"}</td>
                      <td className="px-2.5 py-3">
                        <PaymentBadge kind="shipping" status={s.status} />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1">
                          <Link to={detailLink(s)} aria-label={`Xem ${s.trackingNumber}`} className="rounded-md p-1.5 text-gray-500 hover:bg-gray-100">
                            <Eye size={17} />
                          </Link>
                          <Link to={`${detailLink(s)}?edit=1`} aria-label={`Cập nhật ${s.trackingNumber}`} className="rounded-md p-1.5 text-gray-500 hover:bg-gray-100">
                            <Pencil size={16} />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ul className={`divide-y divide-gray-100 border-t border-gray-200 md:hidden ${loading ? "opacity-60" : ""}`}>
              {rows.map((s) => (
                <li key={s.shippingId}>
                  <Link to={detailLink(s)} className="block px-4 py-3">
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-mono text-xs font-semibold text-gray-900">{s.trackingNumber}</span>
                      <PaymentBadge kind="shipping" status={s.status} />
                    </div>
                    <p className="mt-1 text-sm font-medium text-gray-900">
                      {s.recipientName} <span className="font-normal text-gray-500">· {s.orderId}</span>
                    </p>
                    <p className="truncate text-xs text-gray-500">{s.shippingAddress}</p>
                    <p className="mt-1 text-xs text-gray-500">
                      {formatCurrency(s.shippingFee ?? 0)} ·{" "}
                      {s.actualDeliveryDate
                        ? `Đã giao ${formatDate(s.actualDeliveryDate)}`
                        : `Dự kiến ${formatDate(s.estimatedDeliveryDate) || "—"}`}
                    </p>
                  </Link>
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
                unit="vận đơn"
              />
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
