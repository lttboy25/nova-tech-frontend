import { useEffect, useState } from 'react';
import Button from '../Button';
import TextField from '../TextField';
import TextArea from '../TextArea';
import AlertBanner from '../AlertBanner';
import Modal from './Modal';
import Switch from './Switch';
import {
  createCategory,
  listCategories,
  setCategoryActive,
  updateCategoryInfo,
} from '../../service/categoryService';
import { parseApiError } from '../../utils/apiError';

// Khớp CategoryCreateRequest / CategoryUpdateInfoRequest của BE
const NAME_MIN = 3;
const NAME_MAX = 255;
const DESC_MAX = 1000;

// mode = 'create' | 'edit'.
// onSaved(mode, { statusFailed }) được gọi sau khi lưu thành công (trang cha tự tải lại danh sách).
// statusFailed = true: đã TẠO danh mục nhưng chưa ẩn được như đã chọn.
export default function CategoryFormModal({ open, mode, category, onClose, onSaved }) {
  const isEdit = mode === 'edit';
  const [form, setForm] = useState({ name: '', description: '', active: true });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm({
      name: category?.name ?? '',
      description: category?.description ?? '',
      active: category ? category.status === 'ACTIVE' : true,
    });
    setErrors({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, category?.id]);

  const change = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    setErrors((errs) => ({ ...errs, [name]: undefined, form: undefined }));
  };

  const validate = () => {
    const errs = {};
    const name = form.name.trim();
    if (!name) errs.name = 'Vui lòng nhập tên danh mục';
    else if (name.length < NAME_MIN) errs.name = `Tên danh mục tối thiểu ${NAME_MIN} ký tự`;
    else if (name.length > NAME_MAX) errs.name = `Tên danh mục tối đa ${NAME_MAX} ký tự`;
    if (form.description.length > DESC_MAX) errs.description = `Mô tả tối đa ${DESC_MAX} ký tự`;
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    const name = form.name.trim();
    const description = form.description.trim();

    setSaving(true);
    try {
      // Kiểm trùng tên ở FE cho cả thêm và sửa (MANAGER nhận đủ danh mục, kể cả đang ẩn)
      const all = await listCategories().catch(() => []);
      const dup = all.some((c) => c.id !== category?.id && c.name.trim().toLowerCase() === name.toLowerCase());
      if (dup) {
        setErrors({ name: 'Tên danh mục đã tồn tại' });
        return;
      }

      let statusFailed = false;
      if (isEdit) {
        await updateCategoryInfo({ id: category.id, name, description });
        if ((category.status === 'ACTIVE') !== form.active) await setCategoryActive(category.id, form.active);
      } else {
        const created = await createCategory({ name, description, active: form.active });
        statusFailed = created.statusFailed;
      }
      onSaved(mode, { statusFailed });
    } catch (err) {
      const { httpStatus, network, message, field } = parseApiError(err);
      if (httpStatus === 409) setErrors({ name: 'Tên danh mục đã tồn tại' });
      else if (httpStatus === 404) setErrors({ form: 'Danh mục không còn tồn tại. Hãy tải lại danh sách.' });
      else if (httpStatus === 403) setErrors({ form: 'Bạn không có quyền thực hiện thao tác này.' });
      else if (field === 'name' || field === 'description') setErrors({ [field]: message });
      else setErrors({ form: network || (httpStatus && httpStatus < 500) ? message : 'Không thể lưu danh mục. Vui lòng thử lại.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} title={isEdit ? 'Sửa danh mục' : 'Thêm danh mục'} onClose={onClose} busy={saving}>
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        {errors.form && <AlertBanner type="error">{errors.form}</AlertBanner>}

        <TextField
          id="cat-name"
          name="name"
          label={<>Tên danh mục <span className="text-red-600">*</span></>}
          placeholder="Ví dụ: Laptop"
          value={form.name}
          onChange={change}
          error={errors.name}
          autoFocus
        />

        <TextArea
          id="cat-desc"
          name="description"
          label="Mô tả"
          placeholder="Mô tả ngắn về danh mục"
          value={form.description}
          onChange={change}
          error={errors.description}
        />
        <p className="-mt-3 text-right text-xs text-gray-500">{form.description.length}/{DESC_MAX}</p>

        <div className="flex items-center justify-between gap-4 rounded-lg border border-gray-200 px-4 py-3">
          <div>
            <p className="text-sm font-medium text-gray-900">Hiển thị</p>
            <p className="text-xs text-gray-500">Danh mục hiển thị cho khách hàng trên cửa hàng</p>
          </div>
          <Switch label="Hiển thị" checked={form.active} onChange={(v) => setForm((f) => ({ ...f, active: v }))} />
        </div>

        <div className="flex justify-end gap-3 pt-1">
          <Button variant="secondary" onClick={onClose} disabled={saving}>Hủy</Button>
          <Button type="submit" loading={saving}>Lưu</Button>
        </div>
      </form>
    </Modal>
  );
}