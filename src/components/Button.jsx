import { Loader2 } from 'lucide-react';

const VARIANTS = {
  primary: 'bg-green-600 text-white hover:bg-green-700 active:bg-green-800',
  secondary: 'border border-gray-300 bg-white text-gray-900 hover:bg-gray-50',
  ghost: 'text-green-700 hover:bg-green-50',
  danger: 'border border-red-200 bg-white text-red-600 hover:bg-red-50 hover:border-red-300',
};

const SIZES = {
  s: 'h-8 px-3 text-sm',
  m: 'h-10 px-4 text-sm',
  l: 'h-12 px-5 text-base',
};

// as="button" (mặc định) hoặc as={Link} để dùng như nút nhưng là liên kết
export default function Button({
  as: Comp = 'button',
  variant = 'primary',
  size = 'm',
  loading = false,
  fullWidth = false,
  icon: Icon,
  className = '',
  children,
  ...props
}) {
  const isButton = Comp === 'button';
  return (
    <Comp
      {...(isButton ? { type: 'button', ...props, disabled: props.disabled || loading } : props)}
      className={`inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${VARIANTS[variant]} ${SIZES[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
    >
      {loading ? <Loader2 size={18} className="animate-spin" /> : Icon && <Icon size={18} strokeWidth={1.5} />}
      {children}
    </Comp>
  );
}
