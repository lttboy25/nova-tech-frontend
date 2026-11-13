import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { ChevronRight, CircleAlert, Copy, Lock, RefreshCw } from "lucide-react";

import { getShippingByOrder, updateActualDelivery, updateShippingStatus } from "../../service/shippingService";
import { getPaymentByOrder } from "../../service/paymentService";
import { getAdminOrderDetail } from "../../service/orderService";
import { useToast } from "../../context/ToastContext";
import ShippingTimeline from "../../components/shipping/ShippingTimeline";
import PaymentBadge from "../../components/payment/PaymentBadge";
import Button from "../../components/Button";
import { formatCurrency, getInitials } from "../../utils/format";
import { parseApiError } from "../../utils/apiError";
import { SHIPPING_METHOD, countQuantity } from "../../utils/order";
import {
  SHIPPING_STATUS,
  SHIPPING_TRANSITIONS,
  feeBreakdown,
  isFinalShipping,
  toLocalDateTime,
} from "../../utils/shipping";

const card = "rounded-xl border border-gray-200 bg-white p-5 shadow-card";
const inputCls = (err, disabled) =>
  `h-10 w-full rounded-lg border px-3 text-sm outline-none transition focus:ring-2 focus:ring-green-500/25 ${
    err ? "border-red-600" : "border-gray-300 focus:border-green-600"
  } ${disabled ? "bg-gray-50 text-gray-500" : "bg-white text-gray-900"}`;

// "2026-10-24T09:12:00" -> "2026-10-24" cho <input type="date">
const toDateInput = (iso) => (iso ? String(iso).slice(0, 10) : "");
const todayInput = () => toDateInput(toLocalDateTime(new Date()));

function FieldError({ children }) {
  if (!children) return null;
  return (
    <p className="mt-1 flex items-center gap-1 text-xs text-red-600">
      <CircleAlert size={13} /> {children}
    </p>
  );
}

export default function AdminShippingDetailPage() {
  const { orderId } = useParams();
  const toast = useToast();
  const [shipping, setShipping] = useState(null);
  const [order, setOrder] = useState(null);
  const [payment, setPayment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [status, setStatus] = useState("");
  const [deliveredDate, setDeliveredDate] = useState("");
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const resetForm = useCallback((s) => {
    setStatus(s.status);
    setDeliveredDate(toDateInput(s.actualDeliveryDate));
    setErrors({});
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const s = await getShippingByOrder(orderId);
      setShipping(s);
      resetForm(s);
      // Thông tin phụ: lỗi thì bỏ qua, không chặn trang
      const [o, p] = await Promise.allSettled([getAdminOrderDetail(orderId), getPaymentByOrder(orderId)]);
      setOrder(o.status === "fulfilled" ? o.value : null);
      setPayment(p.status === "fulfilled" ? p.value : null);
    } catch (err) {
      setLoadError(parseApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, [orderId, resetForm]);

  useEffect(() => {
    load();
  }, [load]);

  // Vào từ nút "Sửa" (?edit=1): cuộn tới form cập nhật và focus ô trạng thái
  const [searchParams] = useSearchParams();
  const formRef = useRef(null);
  const statusRef = useRef(null);
  const editMode = searchParams.get("edit") === "1";
  useEffect(() => {
    if (!editMode || !shipping) return;
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    statusRef.current?.focus({ preventScroll: true });
  }, [editMode, shipping?.shippingId]);

  const fee = useMemo(() => feeBreakdown(shipping), [shipping]);

  if (loading && !shipping) {
    return (
      <div className="flex items-center justify-center gap-3 py-16 text-gray-500">
        <RefreshCw className="animate-spin" size={20} /> Đang tải vận đơn...
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="mx-auto max-w-xl rounded-xl border border-red-200 bg-red-50 p-6 text-center">
        <p className="text-red-700">{loadError}</p>
        <Button as={Link} to="/admin/shipping" variant="secondary" className="mt-4">
          Về danh sách giao hàng
        </Button>
      </div>
    );
  }

  const locked = isFinalShipping(shipping.status);
  const options = SHIPPING_TRANSITIONS[shipping.status] ?? [shipping.status];
  const needsDate = status === "DELIVERED";
  const dirty =
    status !== shipping.status || (needsDate && deliveredDate !== toDateInput(shipping.actualDeliveryDate));

  const validate = () => {
    const next = {};
    if (needsDate) {
      if (!deliveredDate) next.deliveredDate = "Vui lòng chọn ngày giao thực tế";
      else if (deliveredDate > todayInput()) next.deliveredDate = "Ngày giao không được ở tương lai";
      else if (order?.orderDate && deliveredDate < toDateInput(order.orderDate))
        next.deliveredDate = "Ngày giao không được trước ngày đặt hàng";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const save = async (e) => {
    e.preventDefault();
    if (!dirty) {
      toast.success("Không có thay đổi");
      return;
    }
    if (!validate()) {
      setErrors((er) => ({ ...er, banner: "Không thể lưu cập nhật. Vui lòng kiểm tra các trường được đánh dấu màu đỏ." }));
      return;
    }
    setSaving(true);
    try {
      let updated;
      if (needsDate) {
        // Giao hôm nay -> lấy giờ hiện tại; ngày cũ hơn -> 12:00 ngày đó
        const when = deliveredDate === todayInput() ? new Date() : new Date(`${deliveredDate}T12:00:00`);
        updated = await updateActualDelivery(shipping.shippingId, toLocalDateTime(when));
      } else {
        updated = await updateShippingStatus(shipping.shippingId, status);
      }
      setShipping(updated);
      resetForm(updated);
      toast.success("Đã lưu cập nhật", `${updated.trackingNumber} → ${SHIPPING_STATUS[updated.status].label}`);
    } catch (err) {
      setErrors({ banner: parseApiError(err).message });
    } finally {
      setSaving(false);
    }
  };

  const copyTracking = async () => {
    try {
      await navigator.clipboard.writeText(shipping.trackingNumber);
      toast.success("Đã sao chép mã vận đơn");
    } catch {
      /* trình duyệt chặn clipboard */
    }
  };

  return (
    <div className="mx-auto max-w-[1200px]">
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm text-gray-500">
        <Link to="/admin/shipping" className="hover:text-green-700">Giao hàng</Link>
        <ChevronRight size={14} />
        <span className="font-mono text-gray-900">{shipping.trackingNumber}</span>
      </nav>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">
          Vận đơn <span className="font-mono">{shipping.trackingNumber}</span>
        </h1>
        <PaymentBadge kind="shipping" status={shipping.status} />
      </div>

      <div className="mt-6 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-5">
          <form
            ref={formRef}
            onSubmit={save}
            noValidate
            className={`${card} scroll-mt-20 ${editMode && !locked ? "ring-2 ring-green-500/40" : ""}`}
          >
            <h2 className="mb-4 font-semibold text-gray-900">Cập nhật giao hàng</h2>

            {errors.banner && (
              <div role="alert" className="mb-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-gray-900">
                <CircleAlert size={18} className="mt-0.5 shrink-0 text-red-600" />
                {errors.banner}
              </div>
            )}
            {locked && (
              <div className="mb-4 flex items-start gap-2 rounded-lg border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-700">
                <Lock size={16} className="mt-0.5 shrink-0" />
                Vận đơn đã {SHIPPING_STATUS[shipping.status].label.toLowerCase()} nên không thể cập nhật thêm.
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label htmlFor="ship-status" className="mb-1.5 block text-sm font-medium text-gray-900">
                  Trạng thái
                </label>
                <select
                  id="ship-status"
                  ref={statusRef}
                  value={status}
                  disabled={locked}
                  onChange={(e) => {
                    setStatus(e.target.value);
                    setErrors({});
                    if (e.target.value === "DELIVERED" && !deliveredDate) setDeliveredDate(todayInput());
                  }}
                  className={inputCls(false, locked)}
                >
                  {options.map((s) => (
                    <option key={s} value={s}>
                      {SHIPPING_STATUS[s].label} ({s})
                    </option>
                  ))}
                </select>
                {!locked && (
                  <p className="mt-1 text-xs text-gray-500">Luồng: Chờ lấy hàng → Đang giao → Đã giao / Đã hủy.</p>
                )}
              </div>

              <div>
                <label htmlFor="ship-tracking" className="mb-1.5 block text-sm font-medium text-gray-900">
                  Mã vận đơn (tracking number)
                </label>
                <div className="flex gap-2">
                  <input id="ship-tracking" value={shipping.trackingNumber ?? ""} readOnly className={`${inputCls(false, true)} font-mono`} />
                  <Button variant="secondary" icon={Copy} onClick={copyTracking} aria-label="Sao chép mã vận đơn" />
                </div>
                <p className="mt-1 text-xs text-gray-500">Mã do hệ thống tự sinh khi tạo vận đơn.</p>
              </div>

              <div>
                <label
                  htmlFor="ship-date"
                  className={`mb-1.5 block text-sm font-medium ${needsDate ? "text-gray-900" : "text-gray-400"}`}
                >
                  Ngày giao thực tế {needsDate && !locked && <span className="text-red-600">*</span>}
                </label>
                <input
                  id="ship-date"
                  type="date"
                  value={deliveredDate}
                  max={todayInput()}
                  disabled={!needsDate || locked}
                  onChange={(e) => {
                    setDeliveredDate(e.target.value);
                    setErrors((er) => ({ ...er, deliveredDate: undefined, banner: undefined }));
                  }}
                  aria-invalid={!!errors.deliveredDate}
                  className={inputCls(errors.deliveredDate, !needsDate || locked)}
                />
                {errors.deliveredDate ? (
                  <FieldError>{errors.deliveredDate}</FieldError>
                ) : (
                  <p className="mt-1 text-xs text-gray-500">
                    {needsDate ? "Khi lưu, vận đơn sẽ chuyển sang Đã giao." : "Chỉ bật khi trạng thái là Đã giao."}
                  </p>
                )}
              </div>
            </div>

            {!locked && (
              <div className="mt-5 flex justify-end gap-2">
                <Button variant="secondary" onClick={() => resetForm(shipping)} disabled={saving || !dirty}>
                  Hủy
                </Button>
                <Button type="submit" loading={saving} disabled={!dirty}>
                  Lưu cập nhật
                </Button>
              </div>
            )}
          </form>

          <section className={card}>
            <h2 className="mb-4 font-semibold text-gray-900">Hành trình</h2>
            <ShippingTimeline shipping={shipping} />
          </section>
        </div>

        <div className="space-y-5">
          <section className={card}>
            <h2 className="mb-3 text-sm font-semibold text-gray-900">Thông tin người nhận</h2>
            <div className="flex items-center gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-green-100 text-sm font-semibold text-green-700">
                {getInitials(shipping.recipientName)}
              </span>
              <div className="min-w-0">
                <p className="truncate font-medium text-gray-900">{shipping.recipientName}</p>
                <p className="text-sm text-gray-500">{shipping.recipientPhone}</p>
              </div>
            </div>
            <p className="mt-3 text-sm text-gray-700">{shipping.shippingAddress}</p>
          </section>

          <section className={card}>
            <h2 className="mb-1 text-sm font-semibold text-gray-900">Đơn hàng liên quan</h2>
            <Link to={`/admin/orders/${shipping.orderId}`} className="font-mono text-sm text-green-700 hover:underline">
              {shipping.orderId}
            </Link>
            <dl className="mt-3 divide-y divide-gray-100 text-sm">
              <div className="flex justify-between py-2">
                <dt className="text-gray-500">Số sản phẩm</dt>
                <dd className="font-medium text-gray-900">{order ? countQuantity(order.orderDetails) : "—"}</dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-gray-500">Tổng tiền</dt>
                <dd className="font-semibold text-gray-900">{order ? formatCurrency(order.totalAmount ?? 0) : "—"}</dd>
              </div>
              <div className="flex items-center justify-between py-2">
                <dt className="text-gray-500">Thanh toán</dt>
                <dd className="font-medium text-gray-900">
                  {payment ? (payment.status === "PAYMENT_SUCCESS" ? "Đã thanh toán" : "Chưa thanh toán") : "—"}
                </dd>
              </div>
            </dl>
          </section>

          <section className={card}>
            <h2 className="mb-2 text-sm font-semibold text-gray-900">Phí vận chuyển</h2>
            <dl className="divide-y divide-gray-100 text-sm">
              <div className="flex justify-between gap-3 py-2">
                <dt className="text-gray-500">Khu vực</dt>
                <dd className="text-right font-medium text-gray-900">{fee.region}</dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-gray-500">Hình thức</dt>
                <dd className="font-medium text-gray-900">{SHIPPING_METHOD[shipping.shippingMethod]?.label ?? shipping.shippingMethod}</dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-gray-500">Phí cơ bản</dt>
                <dd className="font-medium text-gray-900">{formatCurrency(fee.base)}</dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-gray-500">Phụ phí giao nhanh</dt>
                <dd className="font-medium text-gray-900">{formatCurrency(fee.express)}</dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-gray-500">Phụ phí ngoài TP lớn</dt>
                <dd className="font-medium text-gray-900">{formatCurrency(fee.far)}</dd>
              </div>
            </dl>
            <div className="mt-2 flex items-center justify-between border-t border-gray-200 pt-3">
              <span className="font-semibold text-gray-900">Phí ship</span>
              <span className="text-2xl font-bold text-green-700">{formatCurrency(fee.total)}</span>
            </div>
            <p className="mt-1 text-xs text-gray-500">Phí tính theo địa chỉ giao và hình thức vận chuyển.</p>
          </section>
        </div>
      </div>
    </div>
  );
}
