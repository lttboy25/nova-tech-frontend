import api from './api';

// BE: CategoryController (/categories). Ghi/sửa/xóa chỉ MANAGER; lỗi nghiệp vụ trả đúng HTTP status
// (409 trùng tên, 400 còn sản phẩm, 404 không tồn tại) nên axios sẽ ném lỗi -> dùng parseApiError.
// Chuẩn hóa tên field ở đây để đổi BE không phải sửa nhiều chỗ.
// BE đã đổi khung response: { success, status, message, data, errors } (trước đây là { code, message, result })
// -> đọc `data` trước, không có thì dùng `result`
const payload = (res) => res.data?.data ?? res.data?.result;
const toList = (d) => (Array.isArray(d) ? d : d?.content ?? []);

export function normalizeCategory(c) {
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

// Danh sách ít (vài chục) nên lấy hết về, lọc trạng thái và phân trang ở FE
// (lấy từng trang 100 dòng cho tới khi hết, phòng BE giới hạn size)
export async function listCategories(search = '') {
  const PAGE_SIZE = 100;
  const fetchPage = (page) =>
    api.get('/categories', { params: { search: search || undefined, page, size: PAGE_SIZE } }).then(payload);

  const first = await fetchPage(0);
  const items = [...toList(first)];
  for (let p = 1; p < (first?.totalPages ?? 1); p++) items.push(...toList(await fetchPage(p)));
  return items.map(normalizeCategory);
}

export const getCategory = (id) =>
  api.get(`/categories/${id}`).then((res) => normalizeCategory(payload(res)));

// BE chỉ trả sản phẩm ACTIVE của danh mục
export const getCategoryProducts = (id) =>
  api.get(`/categories/${id}/products`).then((res) => toList(payload(res)));

export const createCategory = ({ name, description, active }) =>
  api.post('/categories', { categoryName: name, description, status: active ? 'ACTIVE' : 'INACTIVE' });

export const updateCategoryInfo = ({ id, name, description }) =>
  api.put('/categories/info', { cateId: id, categoryName: name, description });

// BE nhận body là một UUID trần: @RequestBody UUID -> phải gửi chuỗi JSON "uuid"
export const setCategoryActive = (id, active) =>
  api.put(active ? '/categories/active' : '/categories/inactive', JSON.stringify(id), {
    headers: { 'Content-Type': 'application/json' },
  });

export const deleteCategory = (id) => api.delete(`/categories/${id}`);
