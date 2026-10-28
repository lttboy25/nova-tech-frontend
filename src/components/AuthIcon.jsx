// Biểu tượng tròn nền green-50 ở đầu các trang quên/đặt lại mật khẩu
export default function AuthIcon({ icon: Icon, size = 'md' }) {
  const box = size === 'lg' ? 'h-16 w-16' : 'h-14 w-14';
  return (
    <div className={`mx-auto mb-6 flex items-center justify-center rounded-full bg-green-50 text-green-600 ${box}`}>
      <Icon size={size === 'lg' ? 32 : 26} strokeWidth={1.5} />
    </div>
  );
}
