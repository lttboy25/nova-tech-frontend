export const ROLE_INFO = {
  CUSTOMER: { label: 'Customer', tone: 'neutral' },
  MANAGER: { label: 'Manager', tone: 'success' },
  GUEST: { label: 'Guest', tone: 'neutral' },
};

export const USER_STATUS = {
  ACTIVE: { label: 'Đang hoạt động', tone: 'success' },
  INACTIVE: { label: 'Đã khóa', tone: 'danger' },
  PENDING: { label: 'Chờ kích hoạt', tone: 'neutral' },
};

// Quản lý không bị khóa/xóa từ giao diện (khớp thiết kế: nút mờ ở dòng Manager)
export const canManage = (u) => u.role !== 'MANAGER';

// Nhãn + biểu tượng cho dòng nhật ký hoạt động (action/entity/description lấy từ audit log của BE)
export function describeLog(log) {
  const text = `${log.entity} ${log.description}`.toLowerCase();
  if (log.action === 'LOGIN') return { title: 'Đăng nhập thành công', icon: 'login' };
  if (log.action === 'LOGOUT') return { title: 'Đăng xuất', icon: 'logout' };
  const title = log.description || `${log.action} ${log.entity}`.trim();
  if (/order|đơn/.test(text)) return { title, icon: 'order' };
  if (/password|mật khẩu/.test(text)) return { title, icon: 'password' };
  if (log.action === 'CREATE' && /user|account|tài khoản/.test(text)) return { title, icon: 'register' };
  return { title, icon: 'profile' };
}
