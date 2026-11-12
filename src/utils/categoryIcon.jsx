import { Cpu, Headphones, Keyboard, Laptop, Monitor, Mouse, Package, Plug, Server } from 'lucide-react';

const strip = (s = '') => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').toLowerCase();

const RULES = [
  [/laptop/, Laptop],
  [/\bpc\b|may tinh bo/, Server],
  [/man hinh/, Monitor],
  [/chuot/, Mouse],
  [/ban phim/, Keyboard],
  [/tai nghe/, Headphones],
  [/linh kien/, Cpu],
  [/phu kien/, Plug],
];

// Chọn icon theo tên danh mục (không có thì dùng hộp mặc định)
export function CategoryIcon({ name, size = 20, className = '' }) {
  const key = strip(name);
  const Icon = RULES.find(([re]) => re.test(key))?.[1] ?? Package;
  return <Icon size={size} strokeWidth={1.5} className={className} />;
}
