import { Check, X } from "lucide-react";
import { buildJourney } from "../../utils/shipping";
import { formatDateTime } from "../../../../utils/format";
import { formatDate } from "../../../../utils/order";

// Hành trình vận đơn: chấm tròn + đường nối dọc
export default function ShippingTimeline({ shipping, highlightCurrent = false }) {
  const steps = buildJourney(shipping);
  return (
    <ol className="relative">
      {steps.map((s, i) => {
        const last = i === steps.length - 1;
        const date = s.date ? (s.state === "done" ? formatDateTime(s.date) : formatDate(s.date)) : "";
        return (
          <li key={s.key} className="relative flex gap-3 pb-5 last:pb-0">
            {!last && (
              <span
                className={`absolute left-[11px] top-6 h-[calc(100%-20px)] w-0.5 ${
                  s.state === "done" ? "bg-green-600" : "bg-gray-200"
                }`}
              />
            )}
            <span
              className={`relative z-[1] flex size-6 shrink-0 items-center justify-center rounded-full ${
                s.state === "done"
                  ? "bg-green-600 text-white"
                  : s.state === "current"
                    ? "border-2 border-green-600 bg-white"
                    : s.state === "cancelled"
                      ? "bg-red-600 text-white"
                      : "border-2 border-gray-200 bg-white"
              }`}
            >
              {s.state === "done" && <Check size={14} strokeWidth={3} />}
              {s.state === "current" && <span className="size-2.5 rounded-full bg-green-600" />}
              {s.state === "cancelled" && <X size={14} strokeWidth={3} />}
            </span>
            <div
              className={`min-w-0 flex-1 ${
                highlightCurrent && s.state === "current" ? "-mt-1 rounded-lg border border-green-200 bg-green-50 px-3 py-2" : ""
              }`}
            >
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <p
                  className={`text-sm font-medium ${
                    s.state === "todo" ? "text-gray-400" : s.state === "cancelled" ? "text-red-700" : "text-gray-900"
                  } ${highlightCurrent && s.state === "current" ? "text-green-800" : ""}`}
                >
                  {s.title}
                </p>
                {date && <span className="text-xs text-gray-500">{date}</span>}
              </div>
              <p className="text-xs text-gray-500">{s.note}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
