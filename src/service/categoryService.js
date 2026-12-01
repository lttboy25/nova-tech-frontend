import api from './axiosClient';

// BE: CategoryController (/categories)
//   POST   /categories                  (MANAGER)  { categoryName, description }  -> CategoryResponse
//   PUT    /categories/{id}             (MANAGER)  { categoryName, description }
//   PUT    /categories/{id}/active      (MANAGER)  không có body
//   PUT    /categories/{id}/inactive    (MANAGER)  không có body
//   DELETE /categories/{id}             (MANAGER)
//   GET    /categories?search&categoryStatus&page&size   (công khai)
//   GET    /categories/{id}             (công khai)
//   GET    /categories/{id}/products    (công khai)
// Quyền xem: MANAGER thấy cả ACTIVE lẫn INACTIVE; vai trò khác (và khách) chỉ thấy ACTIVE – BE tự lọc theo token.
// Khung response: { success, status, message, data, errors } (vẫn đọc được khung cũ { result }).
const payload = (res) => res.data?.data ?? res.data?.result;
const toList = (d) => (Array.isArray(d) ? d : d?.content ?? []);

export function normalizeCategory(c = {}) {
  return {
    id: c.categoryId ?? c.id ?? null,
    name: c.categoryName ?? c.name ?? '',
    description: c.description ?? '',
    status: c.status ?? 'ACTIVE', // 'ACTIVE' | 'INACTIVE'
    productCount: c.productCount ?? null,
    createdAt: c.createAt ?? c.createdAt ?? null,
    updatedAt: c.updateAt ?? c.updatedAt ?? null,
  };
}

// MANAGER (từ token) -> true. Dùng để quyết định hiển thị ở FE; quyền thật vẫn do BE kiểm soát.
export const isManagerUser = (user) => String(user?.role ?? '').replace(/^ROLE_/, '').toUpperCase() === 'MANAGER';

// Danh sách ít (vài chục) nên lấy hết về, lọc/phân trang ở FE (mỗi trang 100 dòng, phòng BE giới hạn size)
//  status: 'ACTIVE' | 'INACTIVE' | undefined (tất cả – với vai trò khác MANAGER, BE luôn ép về ACTIVE)
export async function listCategories(search = '', { status } = {}) {
  const PAGE_SIZE = 100;
  const fetchPage = (page) =>
    api
      .get('/categories', { params: { search: search || undefined, categoryStatus: status || undefined, page, size: PAGE_SIZE } })
      .then(payload);

  const first = await fetchPage(0);
  const items = [...toList(first)];
  const totalPages = first?.totalPages ?? first?.page?.totalPages ?? 1;
  for (let p = 1; p < totalPages; p++) items.push(...toList(await fetchPage(p)));
  return items.map(normalizeCategory);
}

export const getCategory = (id) =>
  api.get(`/categories/${id}`).then((res) => normalizeCategory(payload(res)));

// ProductInCategoryResponse: name, description, price, stock, createdAt, status, brandName, categoryName, imageUrls
export const getCategoryProducts = (id) =>
  api.get(`/categories/${id}/products`).then((res) => toList(payload(res)));

// BE chỉ nhận tên + mô tả khi tạo (luôn tạo ở trạng thái mặc định).
// Muốn tạo ở trạng thái ẩn thì gọi thêm /inactive; nếu bước này lỗi, danh mục vẫn đã được tạo -> báo qua statusFailed.
export async function createCategory({ name, description, active = true }) {
  const res = await api.post('/categories', { categoryName: name, description });
  const created = normalizeCategory(payload(res));
  let statusFailed = false;
  if (!active && created.id) {
    try {
      await setCategoryActive(created.id, false);
      created.status = 'INACTIVE';
    } catch {
      statusFailed = true;
    }
  }
  return { ...created, statusFailed };
}

export const updateCategoryInfo = ({ id, name, description }) =>
  api.put(`/categories/${id}`, { categoryName: name, description }).then((res) => normalizeCategory(payload(res)));

export const setCategoryActive = (id, active) =>
  api.put(`/categories/${id}/${active ? 'active' : 'inactive'}`).then((res) => normalizeCategory(payload(res)));

export const deleteCategory = (id) => api.delete(`/categories/${id}`);