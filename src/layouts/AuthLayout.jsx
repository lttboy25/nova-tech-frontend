import { Outlet } from 'react-router-dom';
import { ShieldCheck, Truck, Zap } from 'lucide-react';
import Logo from '../components/Logo';
import AuthIllustration from '../components/AuthIllustration';

const BENEFITS = [
  { icon: ShieldCheck, title: 'Hàng chính hãng', desc: 'Nguồn gốc rõ ràng, bảo hành đầy đủ tại hãng.' },
  { icon: Zap, title: 'Tư vấn AI theo ngân sách', desc: 'Gợi ý cấu hình phù hợp với nhu cầu và số tiền bạn có.' },
  { icon: Truck, title: 'Giao nhanh toàn quốc', desc: 'Miễn phí vận chuyển cho đơn từ 2.000.000₫.' },
];

// Bố cục 2 cột cho các trang xác thực (login, register, forgot/reset password)
export default function AuthLayout() {
  return (
    <div className="flex min-h-screen bg-white">
      <aside className="hidden w-1/2 flex-col justify-between bg-green-50 px-12 py-10 lg:flex xl:px-16">
        <Logo />
        <div>
          <h1 className="max-w-md text-4xl font-semibold leading-[44px] text-gray-900">
            Mua sắm thiết bị công nghệ thông minh hơn
          </h1>
          <ul className="mt-10 space-y-6">
            {BENEFITS.map(({ icon: Icon, title, desc }) => (
              <li key={title} className="flex items-start gap-4">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-green-200 bg-white text-green-700">
                  <Icon size={22} strokeWidth={1.5} />
                </span>
                <div>
                  <p className="font-medium text-gray-900">{title}</p>
                  <p className="mt-0.5 text-sm text-gray-600">{desc}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <AuthIllustration className="w-full max-w-md" />
      </aside>

      <main className="flex w-full flex-1 items-center justify-center px-6 py-12 lg:w-1/2">
        <div className="w-full max-w-[420px]">
          <Logo className="mb-10 lg:hidden" />
          <Outlet />
        </div>
      </main>
    </div>
  );
}
