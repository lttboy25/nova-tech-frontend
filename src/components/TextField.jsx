import { forwardRef, useState } from 'react';
import { CircleAlert, Eye, EyeOff } from 'lucide-react';

// error = chuỗi  -> viền đỏ + dòng lỗi bên dưới
// error = true   -> chỉ viền đỏ (dùng khi lỗi hiển thị ở banner)
const TextField = forwardRef(function TextField(
  { label, id, icon: Icon, error, type = 'text', className = '', ...props },
  ref
) {
  const [show, setShow] = useState(false);
  const isPassword = type === 'password';

  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-gray-900">
          {label}
        </label>
      )}
      <div
        className={`flex h-10 items-center gap-2 rounded-lg border px-3 transition ${props.disabled ? 'bg-gray-50 text-gray-500' : 'bg-white'} focus-within:ring-2 focus-within:ring-green-500/25 ${
          error ? 'border-red-600' : 'border-gray-300 focus-within:border-green-600'
        }`}
      >
        {Icon && <Icon size={18} strokeWidth={1.5} className="shrink-0 text-gray-400" />}
        <input
          ref={ref}
          id={id}
          type={isPassword && show ? 'text' : type}
          aria-invalid={!!error}
          className="min-w-0 flex-1 bg-transparent text-base text-gray-900 outline-none sm:text-sm disabled:text-gray-500 placeholder:text-gray-400 focus-visible:outline-none"
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            aria-label={show ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
            className="shrink-0 text-gray-400 hover:text-gray-600"
          >
            {show ? <EyeOff size={18} strokeWidth={1.5} /> : <Eye size={18} strokeWidth={1.5} />}
          </button>
        )}
      </div>
      {typeof error === 'string' && error && (
        <p className="mt-1.5 flex items-center gap-1 text-xs text-red-600">
          <CircleAlert size={14} strokeWidth={1.5} />
          {error}
        </p>
      )}
    </div>
  );
});

export default TextField;
