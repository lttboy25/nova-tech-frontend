import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Banknote,
  Download,
  Eye,
  PackageCheck,
  RefreshCw,
  ShoppingBag,
  TrendingDown,
  TrendingUp,
  TriangleAlert,
} from "lucide-react";

import {
  getBestSellers,
  getBrandRevenue,
  getCategoryRevenue,
  getInventoryStats,
  getOrderStatusStats,
  getRevenueStats,
} from "../../service/statisticsService";
import { getAdminOrders } from "../../service/orderService";
import Button from "../../components/Button";
import StatusBadge from "../../components/order/StatusBadge";
import RevenueBarChart from "../../components/stats/RevenueBarChart";
import DonutChart from "../../components/stats/DonutChart";
import Sparkline from "../../components/stats/Sparkline";
import HBarList from "../../components/stats/HBarList";
import { formatCurrency, formatDateTime, getInitials } from "../../utils/format";
import { parseApiError } from "../../utils/apiError";
import { ORDER_STATUS } from "../../utils/order";
import {
  CHART_MODES,
  RANGES,
  chartRange,
  downloadCsv,
  fillSeries,
  isoLocal,
  pctChange,
  rangeOf,
  sumBy,
} from "../../utils/stats";

const card = "rounded-xl border border-gray-200 bg-white shadow-card";
const LOW_STOCK_THRESHOLD = 10;

// Màu donut khớp màu badge trạng thái đơn
const STATUS_COLORS = {
  PENDING: "#F59E0B",
  CONFIRMED: "#0EA5E9",
  SHIPPING: "#8B5CF6",
  DELIVERED: "#16A34A",
  CANCELLED: "#DC2626",
};

function Segmented({ options, value, onChange, small = false }) {
  return (
    <div className="inline-flex rounded-lg border border-gray-200 bg-white p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          aria-pressed={value === o.value}
          className={`rounded-md px-3 ${small ? "py-1 text-xs" : "py-1.5 text-sm"} transition ${
            value === o.value ? "bg-green-50 font-medium text-green-700" : "text-gray-600 hover:text-gray-900"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function KpiCard({ label, value, icon: Icon, tone = "green", change, hint, spark }) {
  const up = change != null && change >= 0;
  const toneCls = tone === "amber" ? "bg-amber-50 text-amber-600" : "bg-green-50 text-green-700";
  return (
    <div className={`${card} p-4 sm:p-5`}>
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm text-gray-600">{label}</p>
        <span className={`flex size-9 items-center justify-center rounded-lg ${toneCls}`}>
          <Icon size={18} strokeWidth={1.5} />
        </span>
      </div>
      <p className="mt-1 truncate text-2xl font-bold text-gray-900 sm:text-[28px]">{value}</p>
      <div className="mt-2 flex items-end justify-between gap-2">
        <div className="text-xs">
          {change != null ? (
            <>
              <span className={`inline-flex items-center gap-0.5 font-medium ${up ? "text-green-700" : "text-red-600"}`}>
                {up ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
                {Math.abs(change).toFixed(1).replace(".", ",")}%
              </span>
              <span className="block text-gray-500">so với kỳ trước</span>
            </>
          ) : (
            <span className={tone === "amber" ? "text-amber-600" : "text-gray-500"}>{hint}</span>
          )}
        </div>
        {spark && <Sparkline values={spark} color={tone === "amber" ? "#F59E0B" : "#16A34A"} />}
      </div>
    </div>
  );
}

function SectionError({ message, onRetry }) {
  return (
    <div className="py-8 text-center text-sm">
      <p className="text-red-700">{message}</p>
      <Button size="s" variant="secondary" className="mt-3" onClick={onRetry}>
        Thử lại
      </Button>
    </div>
  );
}

export default function AdminDashboardPage() {
  const [range, setRange] = useState("30d");
  const [chartMode, setChartMode] = useState("MONTH");
  const [kpi, setKpi] = useState(null);
  const [chart, setChart] = useState(null);
  const [statusStats, setStatusStats] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [bestSellers, setBestSellers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [recent, setRecent] = useState([]);
  const [showAllStock, setShowAllStock] = useState(false);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [updatedAt, setUpdatedAt] = useState(null);

  // KPI theo khoảng đã chọn + so với kỳ liền trước
  const loadKpi = useCallback(async () => {
    const { from, to, prevFrom, prevTo } = rangeOf(range);
    try {
      const [cur, prev] = await Promise.all([
        getRevenueStats({ period: "DAY", from: isoLocal(from), to: isoLocal(to) }),
        getRevenueStats({ period: "DAY", from: isoLocal(prevFrom), to: isoLocal(prevTo) }),
      ]);
      setKpi({
        revenue: sumBy(cur, (r) => r.totalRevenue),
        orders: sumBy(cur, (r) => r.totalOrders),
        prevRevenue: sumBy(prev, (r) => r.totalRevenue),
        prevOrders: sumBy(prev, (r) => r.totalOrders),
        sparkRevenue: cur.map((r) => Number(r.totalRevenue)),
        sparkOrders: cur.map((r) => Number(r.totalOrders)),
      });
      setErrors((e) => ({ ...e, kpi: null }));
    } catch (err) {
      setErrors((e) => ({ ...e, kpi: parseApiError(err).message }));
    }
  }, [range]);

  const loadChart = useCallback(async () => {
    const { keys, from, to } = chartRange(chartMode);
    try {
      const rows = await getRevenueStats({ period: chartMode, from: isoLocal(from), to: isoLocal(to) });
      setChart(fillSeries(keys, rows));
      setErrors((e) => ({ ...e, chart: null }));
    } catch (err) {
      setErrors((e) => ({ ...e, chart: parseApiError(err).message }));
    }
  }, [chartMode]);

  // Các khối không phụ thuộc bộ lọc thời gian
  const loadStatic = useCallback(async () => {
    const jobs = {
      status: getOrderStatusStats().then(setStatusStats),
      inventory: getInventoryStats(LOW_STOCK_THRESHOLD).then(setInventory),
      best: getBestSellers(5).then(setBestSellers),
      category: getCategoryRevenue().then(setCategories),
      brand: getBrandRevenue().then(setBrands),
      recent: getAdminOrders({ page: 0, size: 5 }).then((p) => setRecent(p?.content ?? [])),
    };
    const keys = Object.keys(jobs);
    const results = await Promise.allSettled(Object.values(jobs));
    const next = {};
    results.forEach((r, i) => {
      next[keys[i]] = r.status === "rejected" ? parseApiError(r.reason).message : null;
    });
    setErrors((e) => ({ ...e, ...next }));
  }, []);

  useEffect(() => {
    loadKpi();
  }, [loadKpi]);

  useEffect(() => {
    loadChart();
  }, [loadChart]);

  useEffect(() => {
    loadStatic().finally(() => {
      setLoading(false);
      setUpdatedAt(new Date());
    });
  }, [loadStatic]);

  const refreshAll = async () => {
    setLoading(true);
    await Promise.all([loadKpi(), loadChart(), loadStatic()]);
    setLoading(false);
    setUpdatedAt(new Date());
  };

  const statusData = useMemo(
    () =>
      Object.keys(ORDER_STATUS).map((key) => ({
        key,
        label: ORDER_STATUS[key].label,
        value: Number(statusStats.find((s) => s.status === key)?.count ?? 0),
        color: STATUS_COLORS[key],
      })),
    [statusStats],
  );
  const totalOrders = sumBy(statusData, (d) => d.value);
  const outOfStock = inventory.filter((i) => i.status === "OUT_OF_STOCK").length;
  const maxBest = Math.max(1, ...bestSellers.map((b) => Number(b.revenue) || 0));
  const rangeLabel = RANGES.find((r) => r.key === range)?.label;

  const exportReport = () => {
    const rows = [
      ["BÁO CÁO TỔNG QUAN NOVATECH", formatDateTime(new Date().toISOString())],
      [],
      [`Doanh thu (${rangeLabel})`, kpi?.revenue ?? 0],
      [`Đơn hàng (${rangeLabel})`, kpi?.orders ?? 0],
      [],
      ["Doanh thu theo kỳ", "Kỳ", "Doanh thu", "Số đơn"],
      ...(chart ?? []).map((s) => ["", s.period, s.revenue, s.orders]),
      [],
      ["Đơn hàng theo trạng thái", "Trạng thái", "Số lượng"],
      ...statusData.map((d) => ["", d.label, d.value]),
      [],
      ["Sản phẩm bán chạy", "Sản phẩm", "Đã bán", "Doanh thu"],
      ...bestSellers.map((b) => ["", b.name, b.totalSold, b.revenue]),
      [],
      ["Tồn kho cảnh báo", "Sản phẩm", "Tồn", "Tình trạng"],
      ...inventory.map((i) => ["", i.name, i.stock, i.status === "OUT_OF_STOCK" ? "Hết hàng" : "Sắp hết"]),
      [],
      ["Doanh thu theo danh mục", "Danh mục", "Doanh thu", "Đã bán"],
      ...categories.map((c) => ["", c.name, c.revenue, c.quantitySold]),
      [],
      ["Doanh thu theo thương hiệu", "Thương hiệu", "Doanh thu", "Đã bán"],
      ...brands.map((b) => ["", b.name, b.revenue, b.quantitySold]),
    ];
    downloadCsv(`bao-cao-tong-quan-${new Date().toISOString().slice(0, 10)}.csv`, rows);
  };

  return (
    <div className="mx-auto max-w-[1200px] space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Tổng quan</h1>
          <p className="mt-1 text-sm text-gray-500">
            Tình hình kinh doanh{updatedAt && ` cập nhật đến ${formatDateTime(updatedAt.toISOString())}`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Segmented options={RANGES.map((r) => ({ value: r.key, label: r.label }))} value={range} onChange={setRange} />
          <Button variant="secondary" icon={RefreshCw} onClick={refreshAll} loading={loading} aria-label="Làm mới" />
          <Button variant="secondary" icon={Download} onClick={exportReport}>
            Xuất báo cáo
          </Button>
        </div>
      </div>

      {/* KPI */}
      {errors.kpi && <SectionError message={errors.kpi} onRetry={loadKpi} />}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <KpiCard
          label={`Doanh thu · ${rangeLabel}`}
          value={kpi ? formatCurrency(kpi.revenue) : "—"}
          icon={Banknote}
          change={kpi ? pctChange(kpi.revenue, kpi.prevRevenue) : null}
          hint="Chưa có kỳ trước để so sánh"
          spark={kpi?.sparkRevenue}
        />
        <KpiCard
          label={`Đơn hàng · ${rangeLabel}`}
          value={kpi ? kpi.orders : "—"}
          icon={ShoppingBag}
          change={kpi ? pctChange(kpi.orders, kpi.prevOrders) : null}
          hint="Không tính đơn đã hủy"
          spark={kpi?.sparkOrders}
        />
        <KpiCard
          label="Đã giao thành công"
          value={statusData.find((d) => d.key === "DELIVERED")?.value ?? "—"}
          icon={PackageCheck}
          hint={totalOrders ? `${((statusData[3].value / totalOrders) * 100).toFixed(1).replace(".", ",")}% tổng đơn` : "—"}
        />
        <KpiCard
          label="Sản phẩm sắp hết hàng"
          value={inventory.length}
          icon={TriangleAlert}
          tone="amber"
          hint={outOfStock ? `${outOfStock} sản phẩm đã hết hàng` : "Cần nhập hàng sớm"}
        />
      </div>

      {/* Doanh thu + Đơn theo trạng thái */}
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.75fr)_minmax(280px,1fr)]">
        <section className={`${card} p-5`}>
          <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-semibold text-gray-900">Doanh thu theo {CHART_MODES[chartMode].label.toLowerCase()}</h2>
              <p className="text-sm text-gray-500">{CHART_MODES[chartMode].sub}</p>
            </div>
            <Segmented
              small
              options={Object.entries(CHART_MODES).map(([value, m]) => ({ value, label: m.label }))}
              value={chartMode}
              onChange={setChartMode}
            />
          </div>
          {errors.chart ? (
            <SectionError message={errors.chart} onRetry={loadChart} />
          ) : chart ? (
            <>
              <RevenueBarChart series={chart} mode={chartMode} />
              <p className="mt-2 text-xs text-gray-500">
                Tổng: <b className="text-gray-900">{formatCurrency(sumBy(chart, (s) => s.revenue))}</b> ·{" "}
                {sumBy(chart, (s) => s.orders)} đơn (không tính đơn đã hủy)
              </p>
            </>
          ) : (
            <div className="h-60 animate-pulse rounded-lg bg-gray-100" />
          )}
        </section>

        <section className={`${card} p-5`}>
          <h2 className="mb-4 font-semibold text-gray-900">Đơn hàng theo trạng thái</h2>
          {errors.status ? (
            <SectionError message={errors.status} onRetry={loadStatic} />
          ) : (
            <>
              <div className="flex justify-center">
                <DonutChart data={statusData} total={totalOrders} />
              </div>
              <ul className="mt-5 space-y-2.5 text-sm">
                {statusData.map((d) => (
                  <li key={d.key} className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-gray-700">
                      <span className="size-2.5 rounded-full" style={{ background: d.color }} />
                      {d.label}
                    </span>
                    <span>
                      <b className="text-gray-900">{d.value}</b>
                      <span className="text-gray-500">
                        {" "}
                        · {totalOrders ? ((d.value / totalOrders) * 100).toFixed(1).replace(".", ",") : 0}%
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      </div>

      {/* Bán chạy + Tồn kho */}
      <div className="grid gap-5 lg:grid-cols-2">
        <section className={`${card} overflow-hidden`}>
          <h2 className="px-5 pb-3 pt-5 font-semibold text-gray-900">Top sản phẩm bán chạy</h2>
          {errors.best ? (
            <SectionError message={errors.best} onRetry={loadStatic} />
          ) : bestSellers.length === 0 ? (
            <p className="px-5 pb-8 pt-4 text-center text-sm text-gray-500">Chưa có sản phẩm nào được bán.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[440px] text-sm">
                <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                  <tr>
                    <th className="w-10 px-5 py-2.5 text-left font-medium">#</th>
                    <th className="px-2 py-2.5 text-left font-medium">Sản phẩm</th>
                    <th className="px-2 py-2.5 text-right font-medium">Đã bán</th>
                    <th className="px-5 py-2.5 text-right font-medium">Doanh thu</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {bestSellers.map((b, i) => (
                    <tr key={b.productId}>
                      <td className="px-5 py-3">
                        <span className="flex size-6 items-center justify-center rounded-full bg-green-50 text-xs font-semibold text-green-700">
                          {i + 1}
                        </span>
                      </td>
                      <td className="max-w-[180px] truncate px-2 py-3 font-medium text-gray-900" title={b.name}>
                        {b.name}
                      </td>
                      <td className="px-2 py-3 text-right text-gray-700">{b.totalSold}</td>
                      <td className="px-5 py-3">
                        <p className="text-right font-semibold text-gray-900">{formatCurrency(b.revenue ?? 0)}</p>
                        <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-gray-100">
                          <span
                            className="block h-full rounded-full bg-green-600"
                            style={{ width: `${(Number(b.revenue) / maxBest) * 100}%` }}
                          />
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className={`${card} overflow-hidden`}>
          <div className="flex items-center justify-between px-5 pb-3 pt-5">
            <h2 className="font-semibold text-gray-900">Tồn kho cảnh báo</h2>
            {inventory.length > 5 && (
              <button
                type="button"
                onClick={() => setShowAllStock((v) => !v)}
                className="text-sm font-medium text-green-700 hover:text-green-800"
              >
                {showAllStock ? "Thu gọn" : `Xem tất cả (${inventory.length})`}
              </button>
            )}
          </div>
          {errors.inventory ? (
            <SectionError message={errors.inventory} onRetry={loadStatic} />
          ) : inventory.length === 0 ? (
            <p className="px-5 pb-8 pt-4 text-center text-sm text-gray-500">
              Không có sản phẩm nào còn dưới {LOW_STOCK_THRESHOLD} cái.
            </p>
          ) : (
            <div className="max-h-[420px] overflow-auto">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-gray-50 text-xs uppercase text-gray-500">
                  <tr>
                    <th className="px-5 py-2.5 text-left font-medium">Sản phẩm</th>
                    <th className="px-2 py-2.5 text-right font-medium">Tồn</th>
                    <th className="px-5 py-2.5 text-left font-medium">Tình trạng</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {(showAllStock ? inventory : inventory.slice(0, 5)).map((p) => {
                    const out = p.status === "OUT_OF_STOCK";
                    return (
                      <tr key={p.productId}>
                        <td className="max-w-[220px] truncate px-5 py-3 font-medium text-gray-900" title={p.name}>
                          {p.name}
                        </td>
                        <td className="px-2 py-3 text-right font-semibold text-gray-900">{p.stock}</td>
                        <td className="px-5 py-3">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                              out ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-700"
                            }`}
                          >
                            <span className={`size-1.5 rounded-full ${out ? "bg-red-500" : "bg-amber-500"}`} />
                            {out ? "Hết hàng" : "Sắp hết"}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {/* Doanh thu theo nhóm */}
      <div className="grid gap-5 lg:grid-cols-2">
        <section className={`${card} p-5`}>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold text-gray-900">Doanh thu theo danh mục</h2>
            <span className="text-xs text-gray-500">Toàn thời gian</span>
          </div>
          {errors.category ? (
            <SectionError message={errors.category} onRetry={loadStatic} />
          ) : (
            <HBarList rows={categories} />
          )}
        </section>
        <section className={`${card} p-5`}>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold text-gray-900">Doanh thu theo thương hiệu</h2>
            <span className="text-xs text-gray-500">Toàn thời gian</span>
          </div>
          {errors.brand ? <SectionError message={errors.brand} onRetry={loadStatic} /> : <HBarList rows={brands} />}
        </section>
      </div>

      {/* Đơn gần đây */}
      <section className={`${card} overflow-hidden`}>
        <div className="flex items-center justify-between px-5 pb-3 pt-5">
          <h2 className="font-semibold text-gray-900">Đơn hàng gần đây</h2>
          <Link to="/admin/orders" className="text-sm font-medium text-green-700 hover:text-green-800">
            Xem tất cả
          </Link>
        </div>
        {errors.recent ? (
          <SectionError message={errors.recent} onRetry={loadStatic} />
        ) : (
          <>
            {/* Bảng trên màn rộng */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                  <tr>
                    <th className="px-5 py-2.5 text-left font-medium">Mã đơn</th>
                    <th className="px-2 py-2.5 text-left font-medium">Khách hàng</th>
                    <th className="px-2 py-2.5 text-left font-medium">Ngày đặt</th>
                    <th className="px-2 py-2.5 text-right font-medium">Tổng tiền</th>
                    <th className="px-2 py-2.5 text-left font-medium">Trạng thái</th>
                    <th className="px-5 py-2.5" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {recent.map((o) => (
                    <tr key={o.orderId} className="hover:bg-gray-50">
                      <td className="whitespace-nowrap px-5 py-3 font-semibold text-gray-900">{o.orderId}</td>
                      <td className="px-2 py-3">
                        <span className="flex items-center gap-2">
                          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-green-100 text-xs font-semibold text-green-700">
                            {getInitials(o.customerName || o.customerEmail || "")}
                          </span>
                          <span className="max-w-[160px] truncate text-gray-900">{o.customerName || o.customerEmail || "—"}</span>
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-2 py-3 text-gray-600">{formatDateTime(o.orderDate)}</td>
                      <td className="whitespace-nowrap px-2 py-3 text-right font-semibold text-gray-900">
                        {formatCurrency(o.totalAmount ?? 0)}
                      </td>
                      <td className="px-2 py-3">
                        <StatusBadge status={o.status} />
                      </td>
                      <td className="px-5 py-3 text-right">
                        <Link
                          to={`/admin/orders/${o.orderId}`}
                          aria-label={`Xem ${o.orderId}`}
                          className="inline-flex rounded-md p-1.5 text-gray-500 hover:bg-gray-100"
                        >
                          <Eye size={17} />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {/* Thẻ trên điện thoại */}
            <ul className="divide-y divide-gray-100 md:hidden">
              {recent.map((o) => (
                <li key={o.orderId}>
                  <Link to={`/admin/orders/${o.orderId}`} className="flex items-center justify-between gap-3 px-5 py-3">
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-gray-900">{o.orderId}</span>
                      <span className="block truncate text-xs text-gray-500">
                        {o.customerName || o.customerEmail} · {formatDateTime(o.orderDate)}
                      </span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span className="block text-sm font-semibold text-gray-900">{formatCurrency(o.totalAmount ?? 0)}</span>
                      <StatusBadge status={o.status} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            {recent.length === 0 && <p className="px-5 pb-8 pt-4 text-center text-sm text-gray-500">Chưa có đơn hàng.</p>}
          </>
        )}
      </section>
    </div>
  );
}
