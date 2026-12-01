import { useEffect, useMemo, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import {
  Banknote,
  CreditCard,
  Info,
  Landmark,
  RefreshCw,
  Smartphone,
} from "lucide-react";

import { useAuth } from "../hooks/useAuth";
import { getCart } from "../service/cartService";
import { cancelOrder, createOrderFromCart } from "../service/orderService";
import {
  createPayment,
  createShipping,
  previewShippingFee,
  processPayment,
} from "../service/checkoutService";
import CheckoutSteps from "../components/order/CheckoutSteps";
import TextField from "../components/TextField";
import Button from "../components/Button";
import AlertBanner from "../components/AlertBanner";
import { formatCurrency, PHONE_REGEX } from "../utils/format";
import { parseApiError } from "../utils/apiError";
import { updateProfile } from "../service/userService";
import { SHIPPING_METHOD } from "../utils/order";

// Khóa sessionStorage lưu các cartItemId được chọn ở trang Giỏ hàng
export const CHECKOUT_KEY = "checkoutItemIds";

// 34 tỉnh/thành sau sáp nhập 2025
const PROVINCES = [
  "TP. Hồ Chí Minh", "Hà Nội", "Đà Nẵng", "Hải Phòng", "Cần Thơ", "Huế",
  "An Giang", "Bắc Ninh", "Cà Mau", "Cao Bằng", "Đắk Lắk", "Điện Biên",
  "Đồng Nai", "Đồng Tháp", "Gia Lai", "Hà Tĩnh", "Hưng Yên", "Khánh Hòa",
  "Lai Châu", "Lâm Đồng", "Lạng Sơn", "Lào Cai", "Nghệ An", "Ninh Bình",
  "Phú Thọ", "Quảng Ngãi", "Quảng Ninh", "Quảng Trị", "Sơn La", "Tây Ninh",
  "Thái Nguyên", "Thanh Hóa", "Tuyên Quang", "Vĩnh Long",
];

// Tìm tỉnh/thành nằm trong một chuỗi địa chỉ (dùng cho địa chỉ đã lưu trong hồ sơ)
function provinceOf(address) {
  if (!address) return "";
  const a = address.toLowerCase();
  return PROVINCES.find((p) => a.includes(p.toLowerCase())) || "";
}

// BE hiện hỗ trợ CASH và CREDIT_CARD; 2 phương thức còn lại để sau
const PAYMENT_OPTIONS = [
  { value: "CASH", label: "Thanh toán khi nhận hàng (COD)", note: "Trả tiền mặt khi nhận hàng", icon: Banknote },
  { value: "CREDIT_CARD", label: "Thẻ tín dụng", note: "Thanh toán giả lập (chưa kết nối cổng thẻ thật)", icon: CreditCard },
  { value: "BANK", label: "Chuyển khoản ngân hàng", note: "Sắp có", icon: Landmark, disabled: true },
  { value: "EWALLET", label: "Ví điện tử", note: "Sắp có", icon: Smartphone, disabled: true },
];

const readSelectedIds = (state) => {
  if (state?.cartItemIds?.length) return state.cartItemIds;
  try {
    return JSON.parse(sessionStorage.getItem(CHECKOUT_KEY)) || [];
  } catch {
    return [];
  }
};

export default function CheckoutPage() {
  const { user, updateUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const selectedIds = useMemo(() => readSelectedIds(location.state), [location.state]);

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [useProfile, setUseProfile] = useState(Boolean(user?.address));
  const [form, setForm] = useState({
    recipientName: user?.fullName || "",
    phone: user?.phone || "",
    province: provinceOf(user?.address) || "TP. Hồ Chí Minh",
    district: "",
    ward: "",
    street: user?.address || "",
  });
  const [errors, setErrors] = useState({});
  const [shippingMethod, setShippingMethod] = useState("STANDARD");
  const [fees, setFees] = useState({ STANDARD: null, EXPRESS: null });
  const [paymentMethod, setPaymentMethod] = useState("CASH");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  // Lấy giỏ hàng rồi giữ lại các sản phẩm đã chọn
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const cart = await getCart();
        const chosen = (cart.items ?? []).filter((item) => selectedIds.includes(item.cartItemId));
        if (!cancelled) setItems(chosen);
      } catch (err) {
        if (!cancelled) setLoadError(parseApiError(err).message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [selectedIds]);

  // Địa chỉ đầy đủ gửi lên BE
  const fullAddress = useMemo(() => {
    if (useProfile) {
      // Địa chỉ hồ sơ đã có tỉnh/thành (vd lưu từ lần đặt hàng trước) -> không ghép thêm lần nữa
      const street = form.street.trim();
      return provinceOf(street) === form.province ? street : [street, form.province].filter(Boolean).join(", ");
    }
    return [form.street, form.ward, form.district, form.province].filter(Boolean).join(", ");
  }, [form, useProfile]);

  // Tính lại phí ship khi đổi tỉnh/thành (BE tính theo địa chỉ + phương thức)
  useEffect(() => {
    if (!form.province) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const [standard, express] = await Promise.all([
          previewShippingFee(fullAddress, "STANDARD"),
          previewShippingFee(fullAddress, "EXPRESS"),
        ]);
        if (!cancelled) setFees({ STANDARD: standard, EXPRESS: express });
      } catch {
        if (!cancelled) setFees({ STANDARD: null, EXPRESS: null });
      }
    }, 400);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [form.province, fullAddress]);

  const subtotal = items.reduce((total, item) => total + Number(item.unitPrice) * item.quantity, 0);
  const shippingFee = fees[shippingMethod];
  const total = subtotal + Number(shippingFee ?? 0);

  const setField = (name) => (e) => {
    setForm((f) => ({ ...f, [name]: e.target.value }));
    setErrors((er) => ({ ...er, [name]: undefined }));
  };

  // Bật "Dùng địa chỉ trong hồ sơ" thì điền lại thông tin từ hồ sơ
  const toggleProfile = (checked) => {
    setUseProfile(checked);
    if (checked) {
      setForm((f) => ({
        ...f,
        recipientName: user?.fullName || f.recipientName,
        phone: user?.phone || f.phone,
        street: user?.address || f.street,
        province: provinceOf(user?.address) || f.province,
      }));
    }
  };

  const validate = () => {
    const next = {};
    if (!form.recipientName.trim()) next.recipientName = "Vui lòng nhập họ tên người nhận";
    if (!PHONE_REGEX.test(form.phone.replace(/\s/g, ""))) next.phone = "Số điện thoại không hợp lệ";
    if (!useProfile && !form.ward.trim()) next.ward = "Vui lòng nhập phường/xã";
    if (!form.street.trim()) next.street = "Vui lòng nhập địa chỉ cụ thể";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  // Khách chưa có địa chỉ trong hồ sơ -> lưu luôn địa chỉ vừa nhập làm địa chỉ mặc định.
  // Lỗi khi lưu KHÔNG làm hỏng đơn hàng (đơn + giao hàng đã tạo xong).
  const saveAddressToProfile = async () => {
    if (user?.address?.trim() || !fullAddress.trim()) return;
    try {
      await updateProfile({ address: fullAddress.slice(0, 255) });
      updateUser({ address: fullAddress.slice(0, 255) });
    } catch {
      /* bỏ qua: khách vẫn sửa được ở trang Hồ sơ */
    }
  };

  // Đặt hàng: tạo đơn -> thông tin giao hàng -> thanh toán -> xử lý thanh toán
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting || !validate()) return;
    if (!items.length) { setSubmitError("Giỏ hàng không có sản phẩm được chọn."); return; }
    if (shippingFee == null) { setSubmitError("Chưa tính được phí vận chuyển. Vui lòng thử lại."); return; }

    setSubmitting(true);
    setSubmitError("");
    let orderId = null;
    try {
      const order = await createOrderFromCart(items.map((item) => item.cartItemId));
      orderId = order?.orderId;
      if (!orderId) throw new Error("Backend không trả về mã đơn hàng.");

      await createShipping({
        orderId,
        recipientName: form.recipientName.trim(),
        recipientPhone: form.phone.replace(/\s/g, ""),
        shippingAddress: fullAddress,
        shippingMethod,
      });
      await saveAddressToProfile();
      const payment = await createPayment(orderId, paymentMethod);
      if (!payment?.paymentId) throw new Error("Backend không trả về mã thanh toán.");
      // COD: tiền thu khi giao hàng, manager xác nhận sau → không xử lý thanh toán ngay
      if (paymentMethod !== "CASH") {
        try {
          await processPayment(payment.paymentId);
        } catch (payErr) {
          // Don va giao hang da tao xong, chi buoc thanh toan loi -> giu don, cho khach thanh toan lai
          sessionStorage.removeItem(CHECKOUT_KEY);
          navigate(`/payment/${orderId}`, { replace: true });
          return;
        }
      }

      sessionStorage.removeItem(CHECKOUT_KEY);

      navigate(`/order-result/${orderId}`, { replace: true });
    } catch (err) {
      const { message } = parseApiError(err);
      if (orderId) {
        // Hoàn tồn kho và chuyển đơn sang CANCELLED nếu Shipping/Payment thất bại.
        try { await cancelOrder(orderId); } catch { /* vẫn hiển thị lỗi gốc */ }
        sessionStorage.removeItem(CHECKOUT_KEY);
        navigate(`/order-result/${orderId}`, { replace: true, state: { failed: true, message } });
      } else {
        setSubmitError(message);
        setSubmitting(false);
      }
    }
  };

  if (!selectedIds.length) return <Navigate to="/cart" replace />;

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center gap-3 text-gray-500">
        <RefreshCw className="animate-spin" size={22} />
        <span>Đang tải thông tin thanh toán...</span>
      </div>
    );
  }

  if (loadError || !items.length) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <p className="text-gray-700">
          {loadError || "Các sản phẩm đã chọn không còn trong giỏ hàng."}
        </p>
        <Button as={Link} to="/cart" className="mt-4">
          Quay lại giỏ hàng
        </Button>
      </div>
    );
  }

  const card = "rounded-xl border border-gray-200 bg-white p-5 shadow-card sm:p-6";
  const select =
    "h-10 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-900 outline-none focus:border-green-600 focus:ring-2 focus:ring-green-500/25";

  return (
    <div className="mx-auto max-w-container px-4 pb-16 pt-8 sm:px-6">
      <CheckoutSteps current={2} />
      <h1 className="mb-6 text-3xl font-bold text-gray-900">Thanh toán</h1>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.7fr)_minmax(320px,1fr)]"
      >
        <div className="space-y-5">
          {/* 1. Thông tin giao hàng */}
          <section className={card}>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <h2 className="flex items-center gap-3 text-lg font-semibold text-gray-900">
                <span className="flex size-7 items-center justify-center rounded-full bg-green-600 text-sm text-white">1</span>
                Thông tin giao hàng
              </h2>
              <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-700">
                <input
                  type="checkbox"
                  checked={useProfile}
                  onChange={(e) => toggleProfile(e.target.checked)}
                  className="size-4 accent-green-600"
                />
                Dùng địa chỉ trong hồ sơ
              </label>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                id="recipientName"
                label="Họ tên người nhận"
                value={form.recipientName}
                onChange={setField("recipientName")}
                error={errors.recipientName}
              />
              <TextField
                id="phone"
                label="Số điện thoại"
                inputMode="tel"
                value={form.phone}
                onChange={setField("phone")}
                error={errors.phone}
              />
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="province" className="mb-1.5 block text-sm font-medium text-gray-900">
                  Tỉnh/Thành
                </label>
                <select id="province" value={form.province} onChange={setField("province")} className={select}>
                  {PROVINCES.map((p) => (
                    <option key={p}>{p}</option>
                  ))}
                </select>
              </div>
              {!useProfile && (
                <>
                  <TextField
                    id="district"
                    label="Quận/Huyện"
                    placeholder="Không bắt buộc"
                    value={form.district}
                    onChange={setField("district")}
                  />
                  <TextField
                    id="ward"
                    label="Phường/Xã"
                    value={form.ward}
                    onChange={setField("ward")}
                    error={errors.ward}
                  />
                </>
              )}
            </div>

            <TextField
              id="street"
              label={useProfile ? "Địa chỉ trong hồ sơ" : "Địa chỉ cụ thể"}
              placeholder="Số nhà, tên đường"
              className="mt-4"
              value={form.street}
              onChange={setField("street")}
              error={errors.street}
            />
          </section>

          {/* 2. Phương thức vận chuyển */}
          <section className={card}>
            <h2 className="mb-4 flex items-center gap-3 text-lg font-semibold text-gray-900">
              <span className="flex size-7 items-center justify-center rounded-full bg-green-600 text-sm text-white">2</span>
              Phương thức vận chuyển
            </h2>
            <div className="space-y-3">
              {Object.entries(SHIPPING_METHOD).map(([value, info]) => (
                <label
                  key={value}
                  className={`flex cursor-pointer items-center gap-3 rounded-lg border p-4 transition ${
                    shippingMethod === value ? "border-green-600 bg-green-50" : "border-gray-200 hover:bg-gray-50"
                  }`}
                >
                  <input
                    type="radio"
                    name="shippingMethod"
                    value={value}
                    checked={shippingMethod === value}
                    onChange={() => setShippingMethod(value)}
                    className="size-4 accent-green-600"
                  />
                  <span className="flex-1">
                    <span className="block text-sm font-medium text-gray-900">{info.label}</span>
                    <span className="block text-xs text-gray-500">{info.note}</span>
                  </span>
                  <span className="text-sm font-semibold text-gray-900">
                    {fees[value] == null ? "—" : formatCurrency(fees[value])}
                  </span>
                </label>
              ))}
            </div>
            <p className="mt-3 flex items-center gap-1.5 text-xs text-gray-500">
              <Info size={14} />
              Phí vận chuyển được tính lại khi bạn đổi địa chỉ giao hàng.
            </p>
          </section>

          {/* 3. Phương thức thanh toán */}
          <section className={card}>
            <h2 className="mb-4 flex items-center gap-3 text-lg font-semibold text-gray-900">
              <span className="flex size-7 items-center justify-center rounded-full bg-green-600 text-sm text-white">3</span>
              Phương thức thanh toán
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {PAYMENT_OPTIONS.map(({ value, label, note, icon: Icon, disabled }) => (
                <label
                  key={value}
                  className={`flex items-center gap-3 rounded-lg border p-4 transition ${
                    disabled
                      ? "cursor-not-allowed border-gray-200 opacity-50"
                      : paymentMethod === value
                        ? "cursor-pointer border-green-600 bg-green-50"
                        : "cursor-pointer border-gray-200 hover:bg-gray-50"
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value={value}
                    disabled={disabled}
                    checked={paymentMethod === value}
                    onChange={() => setPaymentMethod(value)}
                    className="size-4 accent-green-600"
                  />
                  <span className="flex size-9 items-center justify-center rounded-lg bg-gray-50 text-gray-600">
                    <Icon size={18} strokeWidth={1.5} />
                  </span>
                  <span>
                    <span className="block text-sm font-medium text-gray-900">{label}</span>
                    <span className="block text-xs text-gray-500">{note}</span>
                  </span>
                </label>
              ))}
            </div>
          </section>
        </div>

        {/* Tóm tắt đơn hàng */}
        <aside className={`${card} lg:sticky lg:top-5`}>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900">Đơn hàng của bạn</h2>
            <Link to="/cart" className="text-sm font-medium text-green-700 hover:text-green-800">
              Sửa giỏ hàng
            </Link>
          </div>

          <ul className="space-y-3 border-b border-gray-200 pb-4">
            {items.map((item) => (
              <li key={item.cartItemId} className="flex items-start gap-3">
                <span className="relative flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-gray-50">
                  {item.imageUrl && <img src={item.imageUrl} alt="" className="size-full object-contain p-1" />}
                  <span className="absolute -left-1.5 -top-1.5 flex size-5 items-center justify-center rounded-full bg-gray-900 text-[11px] text-white">
                    {item.quantity}
                  </span>
                </span>
                <span className="min-w-0 flex-1 text-sm font-medium text-gray-900">
                  {item.name}
                  {item.variantName && <span className="block text-xs font-normal text-gray-500">Phân loại: {item.variantName}</span>}
                </span>
                <span className="text-sm font-semibold text-gray-900">
                  {formatCurrency(Number(item.unitPrice) * item.quantity)}
                </span>
              </li>
            ))}
          </ul>

          <dl className="space-y-2 border-b border-gray-200 py-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-gray-600">Tạm tính</dt>
              <dd className="font-medium text-gray-900">{formatCurrency(subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-gray-600">Phí vận chuyển</dt>
              <dd className="font-medium text-gray-900">
                {shippingFee == null ? "—" : formatCurrency(shippingFee)}
              </dd>
            </div>
          </dl>

          <div className="flex items-center justify-between py-4">
            <span className="font-medium text-gray-900">Tổng thanh toán</span>
            <span className="text-2xl font-bold text-green-700">{formatCurrency(total)}</span>
          </div>

          {submitError && <AlertBanner>{submitError}</AlertBanner>}

          <Button type="submit" size="l" fullWidth loading={submitting} disabled={shippingFee == null || submitting}>
            Đặt hàng
          </Button>
        </aside>
      </form>
    </div>
  );
}
