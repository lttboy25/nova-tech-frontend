import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, Eye, MousePointerClick, Search, SearchX, ShoppingCart, TrendingDown, TrendingUp, Users } from "lucide-react";

import {
    getHotOutOfStock,
    getLowCartRate,
    getOverview,
    getSearchKeywords,
    getTopProducts,
    getZeroResultSearches,
} from "../../service/trackingAdminService";
import { parseApiError } from "../../utils/apiError";
import { pctChange } from "../../utils/stats";
import { formatPrice } from "../../utils/product";

const card = "rounded-xl border border-gray-200 bg-white shadow-card";
const th = "px-4 py-2.5 text-left text-xs font-medium uppercase tracking-wide text-gray-500";
const nf = new Intl.NumberFormat("vi-VN");
const pct = (v) => (v == null ? "—" : `${v.toFixed(1).replace(".", ",")}%`);
const MIN_VIEWERS = 5;

const RANGES = [
    { value: 7, label: "7 ngày" },
    { value: 30, label: "30 ngày" },
    { value: 90, label: "90 ngày" },
];

/* ---------- UI nhỏ ---------- */

function Segmented({ options, value, onChange }) {
    return (
        <div className="inline-flex rounded-lg border border-gray-200 bg-white p-0.5">
            {options.map((o) => (
                <button
                    key={o.value}
                    type="button"
                    aria-pressed={value === o.value}
                    onClick={() => onChange(o.value)}
                    className={`rounded-md px-3 py-1.5 text-sm transition ${
                        value === o.value ? "bg-green-50 font-medium text-green-700" : "text-gray-600 hover:text-gray-900"
                    }`}
                >
                    {o.label}
                </button>
            ))}
        </div>
    );
}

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
            <p className="mt-1 truncate text-2xl font-bold text-gray-900 sm:text-[28px]">{value}</p>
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
                    <span className="text-gray-500">{hint ?? "Chưa có dữ liệu kỳ trước"}</span>
                )}
            </div>
        </div>
    );
}

function Card({ title, sub, children }) {
    return (
        <section className={card}>
            <div className="px-5 pb-3 pt-5">
                <h2 className="font-semibold text-gray-900">{title}</h2>
                {sub && <p className="text-sm text-gray-500">{sub}</p>}
            </div>
            {children}
        </section>
    );
}

function useFetch(fn, deps) {
    const [state, setState] = useState({ data: null, error: null, loading: true });
    const [tick, setTick] = useState(0);
    useEffect(() => {
        let alive = true;
        setState((s) => ({ ...s, loading: true, error: null }));
        fn()
            .then((data) => alive && setState({ data, error: null, loading: false }))
            .catch((err) => alive && setState({ data: null, error: parseApiError(err).message, loading: false }));
        return () => { alive = false; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [...deps, tick]);
    return { ...state, retry: () => setTick((t) => t + 1) };
}

function Async({ state, empty, children }) {
    if (state.error) {
        return (
            <div className="py-8 text-center text-sm">
                <p className="text-red-700">{state.error}</p>
                <button type="button" onClick={state.retry} className="mt-3 rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium hover:bg-gray-50">
                    Thử lại
                </button>
            </div>
        );
    }
    if (state.loading || state.data == null) return <div className="m-5 h-40 animate-pulse rounded-lg bg-gray-100" />;
    if (Array.isArray(state.data) && state.data.length === 0) {
        return <p className="px-5 pb-8 pt-2 text-center text-sm text-gray-500">{empty}</p>;
    }
    return children(state.data);
}

function StockBadge({ stock }) {
    if (stock == null || stock <= 0) return <span className="rounded-full bg-red-50 px-2 py-0.5 text-xs font-medium text-red-700">Hết hàng</span>;
    if (stock <= 5) return <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700">Sắp hết ({stock})</span>;
    return <span className="text-gray-600">{nf.format(stock)}</span>;
}

/* ---------- Bảng ---------- */

/** Bảng sản phẩm kèm mức độ quan tâm. Điểm = khách xem x1 + khách thêm giỏ x3 + khách mua x5. */
function ProductTable({ rows, restock = false }) {
    const max = Math.max(1, ...rows.map((r) => r.score));
    return (
        <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-sm">
                <thead className="bg-gray-50/75">
                <tr>
                    <th className={`${th} w-12 pl-5`}>#</th>
                    <th className={th}>Sản phẩm</th>
                    <th className={th}>Giá</th>
                    <th className={th}>Tồn kho</th>
                    <th className={`${th} text-right`} title="Số khách khác nhau đã xem (lượt xem tính cả xem lại)">Người xem</th>
                    <th className={`${th} text-right`}>Thêm giỏ</th>
                    <th className={`${th} text-right`}>Đã mua</th>
                    <th className={`${th} text-right`} title="Trong số khách đã xem, bao nhiêu % thêm vào giỏ">Tỉ lệ thêm giỏ</th>
                    <th className={`${th} ${restock ? "" : "pr-5"} text-right`} title="Xem x1 + thêm giỏ x3 + mua x5 (mỗi khách tính 1 lần)">Điểm</th>
                    {restock && <th className={`${th} pr-5 text-right`} />}
                </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                {rows.map((p, i) => (
                    <tr key={p.productId} className="hover:bg-gray-50/60">
                        <td className="py-3 pl-5 text-gray-500">{i + 1}</td>
                        <td className="px-4 py-3">
                            <Link to={`/admin/products/${p.productId}`} className="block max-w-[320px] truncate font-medium text-gray-900 hover:text-green-700">
                                {p.name}
                            </Link>
                            <p className="text-xs text-gray-500">{[p.brand, p.category].filter(Boolean).join(" · ") || "—"}</p>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-gray-900">{formatPrice(p.price)}</td>
                        <td className="px-4 py-3"><StockBadge stock={p.stock} /></td>
                        <td className="px-4 py-3 text-right text-gray-900" title={`${nf.format(p.views)} lượt xem`}>{nf.format(p.viewers)}</td>
                        <td className="px-4 py-3 text-right text-gray-900">{nf.format(p.cartAdders)}</td>
                        <td className="px-4 py-3 text-right text-gray-900">{nf.format(p.buyers)}</td>
                        <td className="px-4 py-3 text-right text-gray-600">{pct(p.cartRate)}</td>
                        <td className={`px-4 py-3 ${restock ? "" : "pr-5"}`}>
                            <div className="flex items-center justify-end gap-2">
                                <span className="hidden h-1.5 w-16 overflow-hidden rounded-full bg-gray-100 sm:block">
                                    <span className="block h-full rounded-full bg-green-600" style={{ width: `${(p.score / max) * 100}%` }} />
                                </span>
                                <span className="w-10 text-right font-semibold text-gray-900">{nf.format(p.score)}</span>
                            </div>
                        </td>
                        {restock && (
                            <td className="py-3 pl-2 pr-5 text-right">
                                <Link to={`/admin/products/${p.productId}`} className="inline-flex h-8 items-center rounded-lg bg-green-600 px-3 text-xs font-semibold text-white hover:bg-green-700">
                                    Nhập hàng
                                </Link>
                            </td>
                        )}
                    </tr>
                ))}
                </tbody>
            </table>
        </div>
    );
}

function KeywordTable({ rows, showAvg }) {
    return (
        <div className="overflow-x-auto">
            <table className="w-full min-w-[380px] text-sm">
                <thead className="bg-gray-50/75">
                <tr>
                    <th className={`${th} pl-5`}>Từ khóa</th>
                    <th className={`${th} text-right`}>Lượt tìm</th>
                    <th className={`${th} text-right ${showAvg ? "" : "pr-5"}`}>Người tìm</th>
                    {showAvg && <th className={`${th} pr-5 text-right`}>TB kết quả</th>}
                </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                {rows.map((k) => (
                    <tr key={k.keyword} className="hover:bg-gray-50/60">
                        <td className="max-w-[220px] truncate py-2.5 pl-5 font-medium text-gray-900">{k.keyword}</td>
                        <td className="px-4 py-2.5 text-right text-gray-900">{nf.format(k.searches)}</td>
                        <td className={`px-4 py-2.5 text-right text-gray-600 ${showAvg ? "" : "pr-5"}`}>{nf.format(k.searchers)}</td>
                        {showAvg && (
                            <td className="py-2.5 pl-4 pr-5 text-right text-gray-600">
                                {k.avgResults == null ? "—" : nf.format(Math.round(k.avgResults))}
                            </td>
                        )}
                    </tr>
                ))}
                </tbody>
            </table>
        </div>
    );
}

/* ---------- Trang ---------- */

export default function AdminBehaviorPage() {
    const [days, setDays] = useState(7);

    const overview = useFetch(() => getOverview(days), [days]);
    const top = useFetch(() => getTopProducts(days, 10), [days]);
    const hot = useFetch(() => getHotOutOfStock(days, 10), [days]);
    const kw = useFetch(() => getSearchKeywords(days, 10), [days]);
    const zero = useFetch(() => getZeroResultSearches(days, 10), [days]);
    const low = useFetch(() => getLowCartRate(days, 10, MIN_VIEWERS), [days]);

    const cur = overview.data?.current;
    const prev = overview.data?.previous;
    const zeroRate = cur && cur.searches > 0 ? (cur.zeroSearches / cur.searches) * 100 : null;
    const ph = overview.loading ? "…" : "0";

    return (
        <div className="space-y-6 pb-12">
            <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900">Hành vi người dùng</h1>
                    <p className="mt-1 text-gray-600">Khách đang xem, thêm giỏ, mua và tìm gì, để biết nên nhập hàng nào và sửa chỗ nào.</p>
                </div>
                <Segmented options={RANGES} value={days} onChange={setDays} />
            </div>

            {overview.error && <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{overview.error}</p>}

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                <StatCard label="Lượt xem sản phẩm" icon={Eye}
                          value={cur ? nf.format(cur.views) : ph} change={cur && prev ? pctChange(cur.views, prev.views) : null} />
                <StatCard label="Khách đã xem" icon={Users}
                          value={cur ? nf.format(cur.visitors) : ph} change={cur && prev ? pctChange(cur.visitors, prev.visitors) : null}
                          hint="Đếm theo tài khoản hoặc thiết bị" />
                <StatCard label="Lượt thêm giỏ" icon={ShoppingCart}
                          value={cur ? nf.format(cur.cartAdds) : ph} change={cur && prev ? pctChange(cur.cartAdds, prev.cartAdds) : null} />
                <StatCard label="Tỉ lệ thêm giỏ" icon={MousePointerClick}
                          value={cur ? pct(cur.cartRate) : ph}
                          change={cur?.cartRate != null && prev?.cartRate != null ? pctChange(cur.cartRate, prev.cartRate) : null}
                          hint="Khách đã xem sản phẩm rồi thêm vào giỏ" />
                <StatCard label="Lượt tìm kiếm" icon={Search}
                          value={cur ? nf.format(cur.searches) : ph} change={cur && prev ? pctChange(cur.searches, prev.searches) : null} />
                <StatCard label="Tìm không ra kết quả" icon={SearchX}
                          value={zeroRate == null ? "—" : `${zeroRate.toFixed(1).replace(".", ",")}%`}
                          hint={cur ? `${nf.format(cur.zeroSearches)} / ${nf.format(cur.searches)} lượt tìm` : undefined} />
            </div>

            <Card
                title="Sản phẩm được quan tâm nhất"
                sub={`${days} ngày gần nhất, xếp theo điểm quan tâm: mỗi khách xem = 1, thêm giỏ = 3, mua = 5 điểm`}
            >
                <Async state={top} empty="Chưa có lượt xem, thêm giỏ hay mua nào trong khoảng thời gian này.">
                    {(rows) => <ProductTable rows={rows} />}
                </Async>
            </Card>

            <Card title="Được quan tâm nhưng đã hết hàng" sub="Xếp theo điểm quan tâm. Nên nhập những sản phẩm này trước để không mất khách">
                <Async state={hot} empty="Không có sản phẩm hot nào đang hết hàng.">
                    {(rows) => (
                        <>
                            <div className="mx-5 mb-3 flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
                                <AlertTriangle size={16} className="shrink-0 text-amber-600" />
                                {rows.length} sản phẩm đang có người quan tâm nhưng không còn hàng
                            </div>
                            <ProductTable rows={rows} restock />
                        </>
                    )}
                </Async>
            </Card>

            <Card
                title="Xem nhiều nhưng ít thêm giỏ"
                sub={`Có từ ${MIN_VIEWERS} khách xem trở lên, xếp theo tỉ lệ thêm giỏ thấp nhất. Thường do giá cao hoặc mô tả / ảnh chưa thuyết phục`}
            >
                <Async state={low} empty={`Chưa có sản phẩm nào đủ ${MIN_VIEWERS} khách xem trong khoảng thời gian này.`}>
                    {(rows) => <ProductTable rows={rows} />}
                </Async>
            </Card>

            <div className="grid gap-6 xl:grid-cols-2">
                <Card title="Từ khóa tìm kiếm hàng đầu" sub={`${days} ngày gần nhất`}>
                    <Async state={kw} empty="Chưa có lượt tìm kiếm nào.">
                        {(rows) => <KeywordTable rows={rows} showAvg />}
                    </Async>
                </Card>
                <Card title="Từ khóa không có kết quả" sub="Cân nhắc nhập thêm hàng hoặc thêm từ đồng nghĩa">
                    <Async state={zero} empty="Chưa ghi nhận từ khóa nào tìm không ra kết quả (hoặc trang tìm kiếm chưa gửi resultCount).">
                        {(rows) => <KeywordTable rows={rows} />}
                    </Async>
                </Card>
            </div>
        </div>
    );
}