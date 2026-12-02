import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
    Banknote,
    ChevronLeft,
    ChevronRight,
    Download,
    PackageCheck,
    Receipt,
    RefreshCw,
    RotateCcw,
    ShoppingBag,
    TrendingDown,
    TrendingUp,
} from "lucide-react";

import {
    getBestSellers,
    getBrandRevenue,
    getCategoryRevenue,
    getCustomerRevenue,
    getRevenueStats,
    getSummary,
} from "../../service/statisticsService";
import Button from "../../components/Button";
import RevenueBarChart from "../../components/stats/RevenueBarChart";
import { formatCurrency, formatDateTime, getInitials } from "../../utils/format";
import { parseApiError } from "../../utils/apiError";
import {
    CHART_MODES,
    STAT_RANGES,
    downloadCsv,
    fillSeries,
    isoDate,
    keysBetween,
    periodFull,
    spanDays,
    statDates,
    sumBy,
} from "../../utils/stats";

const card = "rounded-xl border border-gray-200 bg-white shadow-card";
const EMPTY = "Chưa có dữ liệu trong khoảng thời gian này.";
const PAGE_SIZE = 10;
const MAX_DAY_SPAN = 92; // quá dài thì không cho nhóm theo ngày (biểu đồ quá dày)

const TABS = [
    { key: "time", label: "Theo thời gian" },
    { key: "customer", label: "Theo khách hàng" },
    { key: "brand", label: "Theo thương hiệu" },
    { key: "category", label: "Theo danh mục" },
    { key: "product", label: "Sản phẩm bán chạy" },
];

const today = () => isoDate(new Date());
const fileStamp = () => new Date().toISOString().slice(0, 10);
const rangeText = (from, to) => (from || to ? `${from ?? "…"} → ${to ?? "…"}` : "Toàn thời gian");

/* ---------- UI nhỏ dùng chung ---------- */

function Segmented({ options, value, onChange, small = false }) {
    return (
        <div className="inline-flex flex-wrap rounded-lg border border-gray-200 bg-white p-0.5">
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

function SectionError({ message, onRetry }) {
    return (
        <div className="py-8 text-center text-sm">
            <p className="text-red-700">{message}</p>
            {onRetry && (
                <Button size="s" variant="secondary" className="mt-3" onClick={onRetry}>
                    Thử lại
                </Button>
            )}
        </div>
    );
}

// Số dài (doanh thu hàng trăm triệu, hàng tỷ) thu nhỏ chữ thay vì cắt "...", để luôn đọc được đủ con số
const valueSize = (value) => {
    const len = String(value ?? "").length;
    if (len > 14) return "text-lg sm:text-xl";
    if (len > 10) return "text-xl sm:text-2xl";
    return "text-2xl sm:text-[28px]";
};

function StatCard({ label, value, icon: Icon, change, hint }) {
    const up = change != null && change >= 0;
    return (
        <div className={`${card} p-4 sm:p-5`}>
            <div className="flex items-start justify-between gap-2">
                <p className="text-sm text-gray-600">{label}</p>
                <span className="flex size-9 items-center justify-center rounded-lg bg-green-50 text-green-700">
          <Icon size={18} strokeWidth={1.5} />
        </span>
            </div>
            <p
                title={String(value ?? "")}
                className={`mt-1 font-bold tabular-nums [overflow-wrap:anywhere] leading-tight text-gray-900 ${valueSize(value)}`}
            >
                {value}
            </p>
            <div className="mt-2 text-xs">
                {change != null ? (
                    <>
            <span className={`inline-flex items-center gap-0.5 font-medium ${up ? "text-green-700" : "text-red-600"}`}>
              {up ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
                {Math.abs(change).toFixed(1).replace(".", ",")}%
            </span>{" "}
                        <span className="text-gray-500">so với kỳ trước</span>
                    </>
                ) : (
                    <span className="text-gray-500">{hint}</span>
                )}
            </div>
        </div>
    );
}

function Rank({ n }) {
    return (
        <span className="flex size-6 items-center justify-center rounded-full bg-green-50 text-xs font-semibold text-green-700">
      {n}
    </span>
    );
}

function ShareBar({ value, total }) {
    const pct = total > 0 ? (value / total) * 100 : 0;
    return (
        <div className="flex items-center justify-end gap-2">
      <span className="hidden h-1.5 w-24 overflow-hidden rounded-full bg-gray-100 sm:block">
        <span className="block h-full rounded-full bg-green-600" style={{ width: `${Math.max(pct, pct > 0 ? 1.5 : 0)}%` }} />
      </span>
            <span className="w-12 text-right text-gray-600">{pct.toFixed(1).replace(".", ",")}%</span>
        </div>
    );
}

function CardHeader({ title, sub, actions }) {
    return (
        <div className="flex flex-wrap items-start justify-between gap-3 px-5 pb-3 pt-5">
            <div>
                <h2 className="font-semibold text-gray-900">{title}</h2>
                {sub && <p className="text-sm text-gray-500">{sub}</p>}
            </div>
            <div className="flex flex-wrap items-center gap-2">{actions}</div>
        </div>
    );
}

// Tải dữ liệu khi deps đổi; bỏ qua kết quả của lần gọi cũ
function useFetch(fn, deps) {
    const [state, setState] = useState({ data: null, error: null, loading: true });
    const [tick, setTick] = useState(0);
    useEffect(() => {
        let alive = true;
        setState((s) => ({ ...s, loading: true, error: null }));
        fn()
            .then((data) => alive && setState({ data, error: null, loading: false }))
            .catch((err) => alive && setState({ data: null, error: parseApiError(err).message, loading: false }));
        return () => {
            alive = false;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [...deps, tick]);
    return { ...state, retry: () => setTick((t) => t + 1) };
}

function Async({ state, children }) {
    if (state.error) return <SectionError message={state.error} onRetry={state.retry} />;
    if (state.loading || state.data == null) return <div className="m-5 h-48 animate-pulse rounded-lg bg-gray-100" />;
    return children(state.data);
}

async function safeExport(fn) {
    try {
        await fn();
    } catch (err) {
        window.alert(parseApiError(err).message);
    }
}

/* ---------- Tab: theo thời gian ---------- */

const autoMode = (span) => (span <= 62 ? "DAY" : span <= 800 || span === Infinity ? "MONTH" : "YEAR");

function TimeTab({ from, to }) {
    const span = from && to ? spanDays(from, to) : Infinity;
    const [picked, setPicked] = useState(null);
    const mode = picked && !(picked === "DAY" && span > MAX_DAY_SPAN) ? picked : autoMode(span);
    const state = useFetch(
        () =>
            getRevenueStats({
                period: mode,
                from: from ? `${from}T00:00:00` : undefined,
                to: to ? `${to}T23:59:59` : undefined,
            }),
        [mode, from, to],
    );
    const options = Object.entries(CHART_MODES)
        .filter(([value]) => value !== "DAY" || span <= MAX_DAY_SPAN)
        .map(([value, m]) => ({ value, label: m.label }));

    return (
        <section className={`${card} overflow-hidden`}>
            <Async state={state}>
                {(rows) => {
                    // Có đủ from/to thì bù các kỳ không có đơn = 0 để biểu đồ liền mạch
                    const series = from && to ? fillSeries(keysBetween(mode, from, to), rows) : fillSeries(rows.map((r) => r.period), rows);
                    const totalRevenue = sumBy(series, (s) => s.revenue);
                    const totalOrders = sumBy(series, (s) => s.orders);
                    const exportCsv = () =>
                        downloadCsv(`thong-ke-theo-thoi-gian-${fileStamp()}.csv`, [
                            ["Thống kê doanh thu theo thời gian", rangeText(from, to)],
                            [],
                            ["Kỳ", "Số đơn", "Doanh thu", "Giá trị TB/đơn"],
                            ...series.map((s) => [periodFull(s.period, mode), s.orders, s.revenue, s.orders ? Math.round(s.revenue / s.orders) : 0]),
                            ["Tổng", totalOrders, totalRevenue, totalOrders ? Math.round(totalRevenue / totalOrders) : 0],
                        ]);
                    return (
                        <>
                            <CardHeader
                                title={`Doanh thu theo ${CHART_MODES[mode].label.toLowerCase()}`}
                                sub={rangeText(from, to)}
                                actions={
                                    <>
                                        <Segmented small options={options} value={mode} onChange={setPicked} />
                                        <Button variant="secondary" size="s" icon={Download} onClick={exportCsv}>
                                            Xuất CSV
                                        </Button>
                                    </>
                                }
                            />
                            <div className="px-5 pb-4">
                                {series.length ? <RevenueBarChart series={series} mode={mode} /> : <p className="py-8 text-center text-sm text-gray-500">{EMPTY}</p>}
                                {span > MAX_DAY_SPAN && span !== Infinity && (
                                    <p className="mt-1 text-xs text-gray-500">Khoảng trên {MAX_DAY_SPAN} ngày nên chỉ nhóm theo tháng hoặc năm.</p>
                                )}
                            </div>
                            <div className="max-h-[420px] overflow-auto border-t border-gray-100">
                                <table className="w-full min-w-[420px] text-sm">
                                    <thead className="sticky top-0 bg-gray-50 text-xs uppercase text-gray-500">
                                    <tr>
                                        <th className="px-5 py-2.5 text-left font-medium">Kỳ</th>
                                        <th className="px-2 py-2.5 text-right font-medium">Số đơn</th>
                                        <th className="px-2 py-2.5 text-right font-medium">Doanh thu</th>
                                        <th className="px-5 py-2.5 text-right font-medium">Giá trị TB/đơn</th>
                                    </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100">
                                    {[...series].reverse().map((s) => (
                                        <tr key={s.period} className={s.orders ? "" : "text-gray-400"}>
                                            <td className="px-5 py-2.5">{periodFull(s.period, mode)}</td>
                                            <td className="px-2 py-2.5 text-right">{s.orders}</td>
                                            <td className="px-2 py-2.5 text-right font-medium">{formatCurrency(s.revenue)}</td>
                                            <td className="px-5 py-2.5 text-right">{s.orders ? formatCurrency(Math.round(s.revenue / s.orders)) : "—"}</td>
                                        </tr>
                                    ))}
                                    </tbody>
                                    <tfoot className="bg-gray-50 font-semibold text-gray-900">
                                    <tr>
                                        <td className="px-5 py-2.5">Tổng</td>
                                        <td className="px-2 py-2.5 text-right">{totalOrders}</td>
                                        <td className="px-2 py-2.5 text-right">{formatCurrency(totalRevenue)}</td>
                                        <td className="px-5 py-2.5 text-right">{totalOrders ? formatCurrency(Math.round(totalRevenue / totalOrders)) : "—"}</td>
                                    </tr>
                                    </tfoot>
                                </table>
                            </div>
                        </>
                    );
                }}
            </Async>
        </section>
    );
}

/* ---------- Tab: theo khách hàng (phân trang) ---------- */

function CustomerTab({ from, to }) {
    const [page, setPage] = useState(0);
    const [exporting, setExporting] = useState(false);
    const state = useFetch(() => getCustomerRevenue({ from, to, page, size: PAGE_SIZE }), [from, to, page]);

    const exportCsv = async () => {
        setExporting(true);
        await safeExport(async () => {
            const all = await getCustomerRevenue({ from, to, page: 0, size: 5000 });
            downloadCsv(`thong-ke-theo-khach-hang-${fileStamp()}.csv`, [
                ["Thống kê doanh thu theo khách hàng", rangeText(from, to)],
                [],
                ["#", "Khách hàng", "Email", "Số đơn", "Tổng chi tiêu", "Đơn gần nhất"],
                ...(all?.content ?? []).map((c, i) => [i + 1, c.fullName, c.email, c.totalOrders, c.totalSpent, c.lastOrderDate]),
            ]);
        });
        setExporting(false);
    };

    return (
        <section className={`${card} overflow-hidden`}>
            <CardHeader
                title="Doanh thu theo khách hàng"
                sub={`${rangeText(from, to)} · xếp theo tổng chi tiêu`}
                actions={
                    <Button variant="secondary" size="s" icon={Download} onClick={exportCsv} loading={exporting}>
                        Xuất CSV
                    </Button>
                }
            />
            <Async state={state}>
                {(data) => {
                    const rows = data?.content ?? [];
                    const totalPages = Math.max(data?.totalPages ?? 1, 1);
                    if (!rows.length) return <p className="px-5 pb-8 pt-4 text-center text-sm text-gray-500">{EMPTY}</p>;
                    return (
                        <>
                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[640px] text-sm">
                                    <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                                    <tr>
                                        <th className="w-10 px-5 py-2.5 text-left font-medium">#</th>
                                        <th className="px-2 py-2.5 text-left font-medium">Khách hàng</th>
                                        <th className="px-2 py-2.5 text-right font-medium">Số đơn</th>
                                        <th className="px-2 py-2.5 text-right font-medium">Tổng chi tiêu</th>
                                        <th className="px-5 py-2.5 text-right font-medium">Đơn gần nhất</th>
                                    </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100">
                                    {rows.map((c, i) => (
                                        <tr key={c.userId} className="hover:bg-gray-50">
                                            <td className="px-5 py-3">
                                                <Rank n={page * PAGE_SIZE + i + 1} />
                                            </td>
                                            <td className="px-2 py-3">
                                                <Link to={`/admin/users/${c.userId}`} className="flex items-center gap-2">
                            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-green-100 text-xs font-semibold text-green-700">
                              {getInitials(c.fullName || c.email || "")}
                            </span>
                                                    <span className="min-w-0">
                              <span className="block max-w-[220px] truncate font-medium text-gray-900">{c.fullName || "—"}</span>
                              <span className="block max-w-[220px] truncate text-xs text-gray-500">{c.email}</span>
                            </span>
                                                </Link>
                                            </td>
                                            <td className="px-2 py-3 text-right text-gray-700">{c.totalOrders}</td>
                                            <td className="px-2 py-3 text-right font-semibold text-gray-900">{formatCurrency(c.totalSpent ?? 0)}</td>
                                            <td className="whitespace-nowrap px-5 py-3 text-right text-gray-600">{formatDateTime(c.lastOrderDate)}</td>
                                        </tr>
                                    ))}
                                    </tbody>
                                </table>
                            </div>
                            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 px-5 py-3 text-sm text-gray-600">
                <span>
                  Trang {page + 1}/{totalPages} · {data.totalElements} khách hàng
                </span>
                                <div className="flex gap-1">
                                    <button
                                        type="button"
                                        aria-label="Trang trước"
                                        disabled={page === 0}
                                        onClick={() => setPage((p) => p - 1)}
                                        className="rounded-md border border-gray-200 p-1.5 hover:bg-gray-50 disabled:opacity-40"
                                    >
                                        <ChevronLeft size={16} />
                                    </button>
                                    <button
                                        type="button"
                                        aria-label="Trang sau"
                                        disabled={page + 1 >= totalPages}
                                        onClick={() => setPage((p) => p + 1)}
                                        className="rounded-md border border-gray-200 p-1.5 hover:bg-gray-50 disabled:opacity-40"
                                    >
                                        <ChevronRight size={16} />
                                    </button>
                                </div>
                            </div>
                        </>
                    );
                }}
            </Async>
        </section>
    );
}

/* ---------- Tab: theo thương hiệu / danh mục ---------- */

function GroupTab({ title, nameLabel, fetcher, fileName, from, to }) {
    const state = useFetch(() => fetcher({ from, to }), [from, to]);
    return (
        <section className={`${card} overflow-hidden`}>
            <Async state={state}>
                {(rows) => {
                    const total = sumBy(rows, (r) => r.revenue);
                    const exportCsv = () =>
                        downloadCsv(`${fileName}-${fileStamp()}.csv`, [
                            [title, rangeText(from, to)],
                            [],
                            ["#", nameLabel, "Đã bán", "Doanh thu", "Tỷ trọng (%)"],
                            ...rows.map((r, i) => [i + 1, r.name, r.quantitySold, r.revenue, total ? ((Number(r.revenue) / total) * 100).toFixed(1) : 0]),
                            ["", "Tổng", sumBy(rows, (r) => r.quantitySold), total, total ? 100 : 0],
                        ]);
                    return (
                        <>
                            <CardHeader
                                title={title}
                                sub={`${rangeText(from, to)} · tổng ${formatCurrency(total)}`}
                                actions={
                                    <Button variant="secondary" size="s" icon={Download} onClick={exportCsv}>
                                        Xuất CSV
                                    </Button>
                                }
                            />
                            {rows.length === 0 ? (
                                <p className="px-5 pb-8 pt-4 text-center text-sm text-gray-500">{EMPTY}</p>
                            ) : (
                                <div className="overflow-x-auto">
                                    <table className="w-full min-w-[520px] text-sm">
                                        <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                                        <tr>
                                            <th className="w-10 px-5 py-2.5 text-left font-medium">#</th>
                                            <th className="px-2 py-2.5 text-left font-medium">{nameLabel}</th>
                                            <th className="px-2 py-2.5 text-right font-medium">Đã bán</th>
                                            <th className="px-2 py-2.5 text-right font-medium">Doanh thu</th>
                                            <th className="px-5 py-2.5 text-right font-medium">Tỷ trọng</th>
                                        </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-100">
                                        {rows.map((r, i) => (
                                            <tr key={r.id ?? r.name}>
                                                <td className="px-5 py-3">
                                                    <Rank n={i + 1} />
                                                </td>
                                                <td className="max-w-[240px] truncate px-2 py-3 font-medium text-gray-900" title={r.name}>
                                                    {r.name}
                                                </td>
                                                <td className="px-2 py-3 text-right text-gray-700">{r.quantitySold}</td>
                                                <td className="px-2 py-3 text-right font-semibold text-gray-900">{formatCurrency(r.revenue ?? 0)}</td>
                                                <td className="px-5 py-3">
                                                    <ShareBar value={Number(r.revenue) || 0} total={total} />
                                                </td>
                                            </tr>
                                        ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </>
                    );
                }}
            </Async>
        </section>
    );
}

/* ---------- Tab: sản phẩm bán chạy ---------- */

function BestSellerTab({ from, to }) {
    const [limit, setLimit] = useState(10);
    const state = useFetch(() => getBestSellers({ limit, from, to }), [limit, from, to]);
    return (
        <section className={`${card} overflow-hidden`}>
            <Async state={state}>
                {(rows) => {
                    const max = Math.max(1, ...rows.map((r) => Number(r.revenue) || 0));
                    const exportCsv = () =>
                        downloadCsv(`san-pham-ban-chay-${fileStamp()}.csv`, [
                            ["Sản phẩm bán chạy", rangeText(from, to)],
                            [],
                            ["#", "Sản phẩm", "Đã bán", "Doanh thu"],
                            ...rows.map((r, i) => [i + 1, r.name, r.totalSold, r.revenue]),
                        ]);
                    return (
                        <>
                            <CardHeader
                                title="Sản phẩm bán chạy"
                                sub={`${rangeText(from, to)} · xếp theo số lượng bán`}
                                actions={
                                    <>
                                        <Segmented
                                            small
                                            options={[5, 10, 20].map((n) => ({ value: n, label: `Top ${n}` }))}
                                            value={limit}
                                            onChange={setLimit}
                                        />
                                        <Button variant="secondary" size="s" icon={Download} onClick={exportCsv}>
                                            Xuất CSV
                                        </Button>
                                    </>
                                }
                            />
                            {rows.length === 0 ? (
                                <p className="px-5 pb-8 pt-4 text-center text-sm text-gray-500">{EMPTY}</p>
                            ) : (
                                <div className="overflow-x-auto">
                                    <table className="w-full min-w-[480px] text-sm">
                                        <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                                        <tr>
                                            <th className="w-10 px-5 py-2.5 text-left font-medium">#</th>
                                            <th className="px-2 py-2.5 text-left font-medium">Sản phẩm</th>
                                            <th className="px-2 py-2.5 text-right font-medium">Đã bán</th>
                                            <th className="px-5 py-2.5 text-right font-medium">Doanh thu</th>
                                        </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-100">
                                        {rows.map((r, i) => (
                                            <tr key={r.productId}>
                                                <td className="px-5 py-3">
                                                    <Rank n={i + 1} />
                                                </td>
                                                <td className="max-w-[260px] truncate px-2 py-3 font-medium text-gray-900" title={r.name}>
                                                    {r.name}
                                                </td>
                                                <td className="px-2 py-3 text-right text-gray-700">{r.totalSold}</td>
                                                <td className="px-5 py-3">
                                                    <p className="text-right font-semibold text-gray-900">{formatCurrency(r.revenue ?? 0)}</p>
                                                    <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-gray-100">
                              <span className="block h-full rounded-full bg-green-600" style={{ width: `${(Number(r.revenue) / max) * 100}%` }} />
                            </span>
                                                </td>
                                            </tr>
                                        ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </>
                    );
                }}
            </Async>
        </section>
    );
}

/* ---------- Trang ---------- */

export default function AdminStatisticsPage() {
    const [rangeKey, setRangeKey] = useState("30d");
    const [custom, setCustom] = useState(() => {
        const t = new Date();
        return { from: isoDate(new Date(t.getFullYear(), t.getMonth(), t.getDate() - 29)), to: isoDate(t) };
    });
    const [tab, setTab] = useState("time");
    const [reloadKey, setReloadKey] = useState(0);

    const customInvalid = rangeKey === "custom" && (!custom.from || !custom.to || custom.from > custom.to);
    const { from, to } = useMemo(() => statDates(rangeKey, custom), [rangeKey, custom]);

    // KPI + so sánh kỳ liền trước (BE tự tính). "Toàn thời gian" thì không có kỳ trước.
    const [summary, setSummary] = useState(null);
    const [summaryError, setSummaryError] = useState(null);
    useEffect(() => {
        if (customInvalid) return undefined;
        let alive = true;
        setSummary(null);
        setSummaryError(null);
        getSummary({ from: from ?? "2000-01-01", to: to ?? today() })
            .then((d) => alive && setSummary(d))
            .catch((err) => alive && setSummaryError(parseApiError(err).message));
        return () => {
            alive = false;
        };
    }, [from, to, customInvalid, reloadKey]);

    const num = (v) => Number(v ?? 0);
    const tabProps = { from, to };
    const tabKey = `${tab}|${from}|${to}|${reloadKey}`;

    return (
        <div className="mx-auto max-w-[1200px] space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900">Thống kê</h1>
                    <p className="mt-1 text-sm text-gray-500">
                        Doanh thu tính trên đơn đã giao hoặc đã thanh toán, không gồm phí vận chuyển và đơn đã hủy.
                    </p>
                </div>
                <Button variant="secondary" icon={RefreshCw} onClick={() => setReloadKey((k) => k + 1)} aria-label="Làm mới" />
            </div>

            {/* Bộ lọc thời gian áp dụng cho toàn trang */}
            <div className="flex flex-wrap items-center gap-3">
                <Segmented options={STAT_RANGES.map((r) => ({ value: r.key, label: r.label }))} value={rangeKey} onChange={setRangeKey} />
                {rangeKey === "custom" && (
                    <div className="flex flex-wrap items-center gap-2 text-sm text-gray-600">
                        <input
                            type="date"
                            value={custom.from}
                            max={custom.to || today()}
                            onChange={(e) => setCustom((c) => ({ ...c, from: e.target.value }))}
                            aria-label="Từ ngày"
                            className="rounded-lg border border-gray-200 bg-white px-3 py-1.5"
                        />
                        <span>đến</span>
                        <input
                            type="date"
                            value={custom.to}
                            min={custom.from}
                            max={today()}
                            onChange={(e) => setCustom((c) => ({ ...c, to: e.target.value }))}
                            aria-label="Đến ngày"
                            className="rounded-lg border border-gray-200 bg-white px-3 py-1.5"
                        />
                    </div>
                )}
            </div>

            {customInvalid ? (
                <p className="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-700">Hãy chọn khoảng ngày hợp lệ (từ ngày không được sau đến ngày).</p>
            ) : (
                <>
                    {summaryError && <SectionError message={summaryError} onRetry={() => setReloadKey((k) => k + 1)} />}
                    <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-5">
                        <StatCard
                            label="Doanh thu"
                            value={summary ? formatCurrency(num(summary.totalRevenue)) : "—"}
                            icon={Banknote}
                            change={rangeKey === "all" ? null : summary?.revenueGrowthPercent}
                            hint={rangeKey === "all" ? "Toàn thời gian" : "Chưa có kỳ trước để so sánh"}
                        />
                        <StatCard
                            label="Đơn tính doanh thu"
                            value={summary ? num(summary.totalOrders) : "—"}
                            icon={ShoppingBag}
                            change={rangeKey === "all" ? null : summary?.orderGrowthPercent}
                            hint={summary ? `${num(summary.allOrders)} đơn ở mọi trạng thái` : "—"}
                        />
                        <StatCard
                            label="Giá trị trung bình / đơn"
                            value={summary ? formatCurrency(num(summary.averageOrderValue)) : "—"}
                            icon={Receipt}
                            hint="Doanh thu chia số đơn"
                        />
                        <StatCard
                            label="Đã giao thành công"
                            value={summary ? num(summary.deliveredOrders) : "—"}
                            icon={PackageCheck}
                            hint={summary ? `${num(summary.cancelledOrders)} đơn đã hủy` : "—"}
                        />
                        <StatCard
                            label="Đã hoàn tiền"
                            value={summary ? formatCurrency(num(summary.refundedAmount)) : "—"}
                            icon={RotateCcw}
                            hint={summary ? `${num(summary.refundedCount)} đơn hủy được hoàn tiền` : "—"}
                        />
                    </div>

                    {/* Tab */}
                    <div role="tablist" className="flex gap-1 overflow-x-auto border-b border-gray-200">
                        {TABS.map((t) => (
                            <button
                                key={t.key}
                                type="button"
                                role="tab"
                                aria-selected={tab === t.key}
                                onClick={() => setTab(t.key)}
                                className={`-mb-px whitespace-nowrap border-b-2 px-4 py-2.5 text-sm transition ${
                                    tab === t.key
                                        ? "border-green-600 font-medium text-green-700"
                                        : "border-transparent text-gray-600 hover:text-gray-900"
                                }`}
                            >
                                {t.label}
                            </button>
                        ))}
                    </div>

                    {/* Chỉ tab đang mở mới gọi API; đổi khoảng thời gian hoặc làm mới thì tải lại */}
                    {tab === "time" && <TimeTab key={tabKey} {...tabProps} />}
                    {tab === "customer" && <CustomerTab key={tabKey} {...tabProps} />}
                    {tab === "brand" && (
                        <GroupTab
                            key={tabKey}
                            {...tabProps}
                            title="Doanh thu theo thương hiệu"
                            nameLabel="Thương hiệu"
                            fetcher={getBrandRevenue}
                            fileName="thong-ke-theo-thuong-hieu"
                        />
                    )}
                    {tab === "category" && (
                        <GroupTab
                            key={tabKey}
                            {...tabProps}
                            title="Doanh thu theo danh mục"
                            nameLabel="Danh mục"
                            fetcher={getCategoryRevenue}
                            fileName="thong-ke-theo-danh-muc"
                        />
                    )}
                    {tab === "product" && <BestSellerTab key={tabKey} {...tabProps} />}
                </>
            )}
        </div>
    );
}