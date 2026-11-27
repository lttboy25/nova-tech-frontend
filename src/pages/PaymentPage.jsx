import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { AlertCircle, ArrowLeft, Banknote, CheckCircle2, CreditCard, FileText, Lock, RefreshCw, XCircle } from "lucide-react";

import { getOrderDetail } from "../service/orderService";
import { createPayment, processPayment } from "../service/paymentService";
import CheckoutSteps from "../components/order/CheckoutSteps";
import StatusBadge from "../components/order/StatusBadge";
import Button from "../components/Button";
import { formatCurrency } from "../utils/format";
import { parseApiError } from "../utils/apiError";
import { PAYMENT_METHOD } from "../utils/order";

/*
 * /payment/:orderId — thanh toán (hoặc thanh toán lại) một đơn chưa trả tiền.
 *
 * Quy tắc của BE (PaymentServiceImpl):
 *  - Mỗi đơn chỉ có 1 payment, phương thức chốt khi tạo (POST /payments).
 *  - CREDIT_CARD: POST /payments/{id}/process (cổng thanh toán giả lập) -> PAYMENT_SUCCESS + hóa đơn.
 *  - CASH (COD): không process online; quản lý xác nhận khi thu tiền.
 *  - Đơn CANCELLED không thanh toán được; đơn của người khác -> 403.
 */

const CARD_EMPTY = { number: "", name: "", expiry: "", cvv: "" };

const onlyDigits = (s) => s.replace(/\D/g, "");
const formatCardNumber = (s) => onlyDigits(s).slice(0, 16).replace(/(\d{4})(?=\d)/g, "$1 ");
const formatExpiry = (s) => {
  const d = onlyDigits(s).slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
};

function validateCard(card) {
  const e = {};
  if (onlyDigits(card.number).length !== 16) e.number = "Số thẻ gồm 16 chữ số";
  if (!card.name.trim()) e.name = "Vui lòng nhập tên chủ thẻ";
  const m = /^(\d{2})\/(\d{2})$/.exec(card.expiry);
  if (!m) e.expiry = "Định dạng MM/YY";
  else {
    const month = Number(m[1]);
    const year = 2000 + Number(m[2]);
    const now = new Date();
    if (month < 1 || month > 12) e.expiry = "Tháng không hợp lệ";
    else if (year < now.getFullYear() || (year === now.getFullYear() && month < now.getMonth() + 1)) e.expiry = "Thẻ đã hết hạn";
  }
  if (!/^\d{3}$/.test(card.cvv)) e.cvv = "CVV gồm 3 chữ số";
  return e;
}

export default function PaymentPage() {
  const { orderId } = useParams();
  const navigate = useNavigate();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null); // { message, status }

  const [method, setMethod] = useState("CREDIT_CARD");
  const [card, setCard] = useState(CARD_EMPTY);
  const [cardErrors, setCardErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [payError, setPayError] = useState("");
  const [cashDone, setCashDone] = useState(false);
  const lock = useRef(false); // chống bấm nhiều lần trước khi state kịp cập nhật

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await getOrderDetail(orderId);
      if (!data) throw Object.assign(new Error("empty"), { empty: true });
      setOrder(data);
      if (data.paymentMethod) setMethod(data.paymentMethod);
    } catch (err) {
      if (err?.empty) setLoadError({ message: "Không có dữ liệu đơn hàng.", status: 404 });
      else {
        const { message, httpStatus } = parseApiError(err);
        setLoadError({ message, status: httpStatus });
      }
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    load();
  }, [load]);

  const setCardField = (key, value) => {
    setCard((c) => ({ ...c, [key]: value }));
    setCardErrors((e) => ({ ...e, [key]: undefined }));
  };

  const handlePay = async (e) => {
    e?.preventDefault();
    if (lock.current || submitting) return;
    setPayError("");

    const payMethod = order.paymentMethod ?? method;
    if (payMethod === "CREDIT_CARD") {
      const errs = validateCard(card);
      setCardErrors(errs);
      if (Object.keys(errs).length) return;
    }

    lock.current = true;
    setSubmitting(true);
    try {
      // Đơn chưa có payment thì tạo trước (phương thức chốt từ đây)
      let paymentId = order.paymentId;
      if (!paymentId) {
        const created = await createPayment(order.orderId, payMethod);
        paymentId = created?.paymentId;
        if (!paymentId) throw new Error("Không tạo được yêu cầu thanh toán.");
        setOrder((o) => ({ ...o, paymentId, paymentMethod: payMethod, paymentStatus: created.status ?? "UNPAID" }));
      }

      if (payMethod === "CASH") {
        setCashDone(true);
        return;
      }

      await processPayment(paymentId);
      navigate(`/order-result/${order.orderId}`, { replace: true });
    } catch (err) {
      setPayError(parseApiError(err).message || "Thanh toán không thành công. Vui lòng thử lại.");
    } finally {
      lock.current = false;
      setSubmitting(false);
    }
  };

  // ---------------------------------------------------------------- trạng thái tải / lỗi
  if (loading) {
    return (
      <div className="mx-auto max-w-container px-4 pb-16 pt-8 sm:px-6">
        <CheckoutSteps current={2} />
        <div className="mx-auto max-w-3xl space-y-4" aria-busy="true">
          <div className="flex items-center justify-center gap-3 py-6 text-gray-500">
            <RefreshCw className="animate-spin" size={20} /> Đang tải thông tin thanh toán...
          </div>
          <div className="h-28 animate-pulse rounded-xl bg-gray-100" />
          <div className="h-64 animate-pulse rounded-xl bg-gray-100" />
        </div>
      </div>
    );
  }

  if (loadError) {
    const forbidden = loadError.status === 403;
    const notFound = loadError.status === 404;
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center sm:px-6">
        <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-red-50 text-red-600">
          <AlertCircle size={32} />
        </span>
        <h1 className="mt-4 text-2xl font-bold text-gray-900">
          {forbidden ? "403 – Bạn không có quyền thanh toán đơn này" : notFound ? "404 – Không tìm thấy đơn hàng" : "Không tải được đơn hàng"}
        </h1>
        <p className="mt-2 text-gray-600">{loadError.message}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {!forbidden && !notFound && (
            <Button onClick={load} icon={RefreshCw}>
              Thử lại
            </Button>
          )}
          <Button as={Link} to="/orders" variant="secondary">
            Về đơn hàng của tôi
          </Button>
        </div>
      </div>
    );
  }

  const paid = order.paymentStatus === "PAYMENT_SUCCESS";
  const cancelled = order.status === "CANCELLED";
  const lockedMethod = order.paymentMethod; // đã có payment -> không đổi phương thức
  const isCashPending = (lockedMethod === "CASH" && !paid) || cashDone;
  const canPay = !paid && !cancelled && !isCashPending;
  const currentMethod = lockedMethod ?? method;

  // ---------------------------------------------------------------- giao diện
  return (
    <div className="mx-auto max-w-container px-4 pb-16 pt-8 sm:px-6">
      <CheckoutSteps current={2} />

      <div className="mx-auto max-w-3xl">
        <Link to={`/orders/${order.orderId}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-green-700 hover:underline">
          <ArrowLeft size={16} /> Quay lại đơn hàng
        </Link>
        <h1 className="mt-3 text-2xl font-bold text-gray-900 sm:text-3xl">Thanh toán đơn hàng</h1>

        {/* Thông tin cần thanh toán */}
        <div className="mt-6 grid grid-cols-1 gap-4 rounded-xl border border-gray-200 bg-white p-5 shadow-card sm:grid-cols-3">
          <div className="min-w-0">
            <p className="text-xs text-gray-500">Mã đơn hàng</p>
            <p className="mt-1 break-all text-sm font-semibold text-gray-900">{order.orderId}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Số tiền cần thanh toán</p>
            <p className="mt-1 text-xl font-bold text-green-700">{formatCurrency(order.totalAmount ?? 0)}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Phương thức / trạng thái</p>
            <p className="mt-1 text-sm font-medium text-gray-900">{PAYMENT_METHOD[currentMethod] ?? "Chưa chọn"}</p>
            <div className="mt-1">
              {order.paymentStatus ? <StatusBadge kind="payment" status={order.paymentStatus} /> : <StatusBadge kind="payment" status="UNPAID" />}
            </div>
          </div>
        </div>

        {/* Không cho thanh toán */}
        {paid && (
          <div role="status" className="mt-6 rounded-xl border border-green-200 bg-green-50 p-6 text-center">
            <CheckCircle2 className="mx-auto text-green-600" size={36} />
            <p className="mt-3 font-semibold text-green-800">Đơn hàng đã được thanh toán.</p>
            <p className="mt-1 text-sm text-green-700">Bạn không cần thanh toán lại.</p>
            <Button as={Link} to={`/orders/${order.orderId}/receipt`} icon={FileText} className="mt-4">
              Xem hóa đơn
            </Button>
          </div>
        )}

        {!paid && cancelled && (
          <div role="alert" className="mt-6 rounded-xl border border-red-200 bg-red-50 p-6 text-center">
            <XCircle className="mx-auto text-red-600" size={36} />
            <p className="mt-3 font-semibold text-red-800">Đơn hàng đã bị hủy, không thể thanh toán.</p>
            <Button as={Link} to="/products" variant="secondary" className="mt-4">
              Tiếp tục mua sắm
            </Button>
          </div>
        )}

        {!paid && !cancelled && isCashPending && (
          <div role="status" className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-6 text-center">
            <Banknote className="mx-auto text-amber-600" size={36} />
            <p className="mt-3 font-semibold text-amber-900">Thanh toán khi nhận hàng (COD) — chờ quản lý xác nhận.</p>
            <p className="mt-1 text-sm text-amber-800">
              Bạn thanh toán bằng tiền mặt khi nhận hàng. Cửa hàng sẽ xác nhận sau khi thu tiền, hóa đơn có sau bước này.
            </p>
            <Button as={Link} to={`/orders/${order.orderId}`} variant="secondary" className="mt-4">
              Xem đơn hàng
            </Button>
          </div>
        )}

        {/* Form thanh toán */}
        {canPay && (
          <form onSubmit={handlePay} noValidate className="mt-6 space-y-5 rounded-xl border border-gray-200 bg-white p-5 shadow-card">
            <fieldset disabled={Boolean(lockedMethod) || submitting}>
              <legend className="text-base font-semibold text-gray-900">Phương thức thanh toán</legend>
              {lockedMethod && <p className="mt-1 text-xs text-gray-500">Phương thức đã được chọn khi đặt hàng.</p>}
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {[
                  { value: "CREDIT_CARD", icon: CreditCard, note: "Thanh toán ngay (cổng thanh toán giả lập)" },
                  { value: "CASH", icon: Banknote, note: "Trả tiền mặt khi nhận hàng" },
                ].map(({ value, icon: Icon, note }) => (
                  <label
                    key={value}
                    className={`flex cursor-pointer items-start gap-3 rounded-lg border p-4 ${
                      currentMethod === value ? "border-green-600 bg-green-50" : "border-gray-200 hover:border-gray-300"
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value={value}
                      checked={currentMethod === value}
                      onChange={() => setMethod(value)}
                      className="mt-1 accent-green-600"
                    />
                    <span className="min-w-0">
                      <span className="flex items-center gap-2 text-sm font-semibold text-gray-900">
                        <Icon size={18} strokeWidth={1.75} /> {PAYMENT_METHOD[value]}
                      </span>
                      <span className="mt-0.5 block text-xs text-gray-500">{note}</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>

            {currentMethod === "CREDIT_CARD" && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field id="card-number" label="Số thẻ" error={cardErrors.number} className="sm:col-span-2">
                  <input
                    id="card-number"
                    inputMode="numeric"
                    autoComplete="cc-number"
                    placeholder="1234 5678 9012 3456"
                    value={card.number}
                    onChange={(e) => setCardField("number", formatCardNumber(e.target.value))}
                    className={inputCls(cardErrors.number)}
                  />
                </Field>
                <Field id="card-name" label="Tên chủ thẻ" error={cardErrors.name} className="sm:col-span-2">
                  <input
                    id="card-name"
                    autoComplete="cc-name"
                    placeholder="NGUYEN VAN A"
                    value={card.name}
                    onChange={(e) => setCardField("name", e.target.value.toUpperCase())}
                    className={inputCls(cardErrors.name)}
                  />
                </Field>
                <Field id="card-expiry" label="Hết hạn (MM/YY)" error={cardErrors.expiry}>
                  <input
                    id="card-expiry"
                    inputMode="numeric"
                    autoComplete="cc-exp"
                    placeholder="12/28"
                    value={card.expiry}
                    onChange={(e) => setCardField("expiry", formatExpiry(e.target.value))}
                    className={inputCls(cardErrors.expiry)}
                  />
                </Field>
                <Field id="card-cvv" label="CVV" error={cardErrors.cvv}>
                  <input
                    id="card-cvv"
                    inputMode="numeric"
                    autoComplete="cc-csc"
                    placeholder="123"
                    value={card.cvv}
                    onChange={(e) => setCardField("cvv", onlyDigits(e.target.value).slice(0, 3))}
                    className={inputCls(cardErrors.cvv)}
                  />
                </Field>
                <p className="flex items-center gap-1.5 text-xs text-gray-500 sm:col-span-2">
                  <Lock size={14} /> Cổng thanh toán giả lập — thông tin thẻ không được gửi hay lưu ở máy chủ.
                </p>
              </div>
            )}

            {payError && (
              <div role="alert" className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                <AlertCircle size={18} className="mt-0.5 shrink-0" />
                <span>
                  Thanh toán thất bại: {payError} Bạn có thể bấm <b>Thử lại</b>.
                </span>
              </div>
            )}

            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <Button as={Link} to={`/orders/${order.orderId}`} variant="secondary" size="l">
                Hủy
              </Button>
              <Button type="submit" size="l" loading={submitting} disabled={submitting}>
                {submitting
                  ? "Đang xử lý..."
                  : payError
                    ? "Thử lại"
                    : currentMethod === "CASH"
                      ? "Xác nhận thanh toán khi nhận hàng"
                      : `Thanh toán ${formatCurrency(order.totalAmount ?? 0)}`}
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

const inputCls = (err) =>
  `h-11 w-full rounded-lg border px-3 text-sm outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100 ${
    err ? "border-red-500" : "border-gray-300"
  }`;

function Field({ id, label, error, className = "", children }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-gray-700">
        {label}
      </label>
      {children}
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}
