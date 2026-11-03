import { Check } from "lucide-react";

const STEPS = ["Giỏ hàng", "Thanh toán", "Hoàn tất"];

// current: 1 = Giỏ hàng, 2 = Thanh toán, 3 = Hoàn tất
export default function CheckoutSteps({ current }) {
  return (
    <div className="mx-auto mb-8 flex max-w-[580px] items-center justify-center">
      {STEPS.map((label, index) => {
        const step = index + 1;
        const done = step < current;
        const active = step === current;
        return (
          <div key={label} className="flex flex-1 items-center last:flex-none">
            <div
              className={`flex items-center gap-2 text-sm ${
                active ? "font-semibold text-green-700" : done ? "text-gray-900" : "text-gray-500"
              }`}
            >
              <span
                className={`flex size-8 items-center justify-center rounded-full ${
                  active
                    ? "bg-green-600 text-white"
                    : done
                      ? "bg-green-100 text-green-700"
                      : "border border-gray-300 bg-white"
                }`}
              >
                {done ? <Check size={16} /> : step}
              </span>
              <span className="whitespace-nowrap">{label}</span>
            </div>
            {step < STEPS.length && (
              <div className={`mx-3 h-px flex-1 ${done ? "bg-green-600" : "bg-gray-200"}`} />
            )}
          </div>
        );
      })}
    </div>
  );
}
