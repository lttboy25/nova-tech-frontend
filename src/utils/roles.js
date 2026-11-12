// Vai trò trong BE: GUEST | CUSTOMER | MANAGER (JWT claim "role"; Spring thêm tiền tố ROLE_)
export const isManager = (user) =>
  String(user?.role ?? '').replace(/^ROLE_/, '').toUpperCase() === 'MANAGER';

// Trang đích sau khi đăng nhập:
//  - quay lại trang đang vào dở (nếu tài khoản được phép vào trang đó)
//  - nếu không: MANAGER -> /admin, CUSTOMER -> /
export function resolvePostLogin(user, from) {
  const path = from?.pathname;
  if (path && path !== '/login' && (!path.startsWith('/admin') || isManager(user))) {
    return `${path}${from.search || ''}${from.hash || ''}`;
  }
  return isManager(user) ? '/admin' : '/';
}
