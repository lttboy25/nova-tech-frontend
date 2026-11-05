import api from './api';

// BE: CategoryController (/categories). Ghi/sửa/xóa chỉ MANAGER; lỗi nghiệp vụ trả đúng HTTP status
// (409 trùng tên, 400 còn sản phẩm, 404 không tồn tại) nên axios sẽ ném lỗi -> dùng parseApiError.
// Chuẩn hóa tên field ở đây để đổi BE không phải sửa nhiều chỗ.
export function normalizeCategory(c) {
  return {
    id: c.categoryId ?? c.id ?? null, // BE hiện CHƯA trả categoryId -> xem hướng dẫn sửa BE
    name: c.categoryName ?? c.name ?? '',
    description: c.description ?? '',
    status: c.status ?? 'ACTIVE', // 'ACTIVE' | 'INACTIVE'
    productCount: c.productCount ?? null, // BE hiện CHƯA trả productCount
    createdAt: c.createdAt ?? null,
  };
}

// Danh sách ít (vài chục) nên lấy một lần, lọc trạng thái và phân trang ở FE
export async function listCategories(search = '') {
  const res = await api.get('/categories', { params: { search: search || undefined, page: 0, size: 500 } });
  const page = res.data?.result;
  return (page?.content ?? []).map(normalizeCategory);
}

export const getCategory = (id) =>
  api.get(`/categories/${id}`).then((res) => normalizeCategory(res.data.result));

// BE chỉ trả sản phẩm ACTIVE của danh mục
export const getCategoryProducts = (id) =>
  api.get(`/categories/${id}/products`).then((res) => res.data.result ?? []);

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
