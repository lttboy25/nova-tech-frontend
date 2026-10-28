// Khung nội dung trang tài khoản: tiêu đề + mô tả, phần thân, (tuỳ chọn) chân card
export default function AccountCard({ title, description, children, footer }) {
  return (
    <section className="rounded-xl border border-gray-200 bg-white shadow-card">
      <div className="border-b border-gray-200 px-6 py-5">
        <h1 className="text-xl font-semibold text-gray-900">{title}</h1>
        {description && <p className="mt-1 text-sm text-gray-600">{description}</p>}
      </div>
      <div className="px-6 py-6">{children}</div>
      {footer && <div className="flex justify-end gap-3 border-t border-gray-200 px-6 py-4">{footer}</div>}
    </section>
  );
}
