export default function TextArea({ label, id, error, className = '', ...props }) {
  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-gray-900">
          {label}
        </label>
      )}
      <textarea
        id={id}
        rows={4}
        className={`w-full resize-y rounded-lg border bg-white px-3 py-2.5 text-base text-gray-900 sm:text-sm placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500/25 ${
          error ? 'border-red-600' : 'border-gray-300 focus:border-green-600'
        }`}
        {...props}
      />
      {typeof error === 'string' && error && <p className="mt-1.5 text-xs text-red-600">{error}</p>}
    </div>
  );
}
