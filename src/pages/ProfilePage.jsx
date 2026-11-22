import { useEffect, useRef, useState } from 'react';
import { Camera } from 'lucide-react';
import AccountCard from '../components/AccountCard';
import Avatar from '../components/Avatar';
import Button from '../components/Button';
import TextField from '../components/TextField';
import TextArea from '../components/TextArea';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../context/ToastContext';
import { CLOUDINARY_ENABLED, uploadImage } from '../service/cloudinaryService';
import { updateProfile } from '../service/userService';
import { parseApiError } from '../utils/apiError';
import { formatDateTime, PHONE_REGEX } from '../utils/format';

const ROLE_LABEL = { CUSTOMER: 'Khách hàng', MANAGER: 'Quản trị viên' };
const ACCEPTED_TYPES = ['image/jpeg', 'image/png'];
const MAX_AVATAR_BYTES = 2 * 1024 * 1024; // 2MB

const toForm = (u) => ({ fullName: u?.fullName || '', phone: u?.phone || '', address: u?.address || '' });

export default function ProfilePage() {
  const { user, updateUser } = useAuth();
  const toast = useToast();
  const fileRef = useRef(null);
  const [form, setForm] = useState(toForm(user));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState(null); // ảnh xem trước trong lúc upload

  useEffect(() => setForm(toForm(user)), [user]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    setErrors((errs) => ({ ...errs, [name]: undefined }));
  };

  const validate = () => {
    const errs = {};
    const name = form.fullName.trim();
    if (!name) errs.fullName = 'Vui lòng nhập họ và tên';
    else if (name.length < 2 || name.length > 100) errs.fullName = 'Họ và tên phải từ 2 đến 100 ký tự';
    const phone = form.phone.replace(/\s/g, '');
    if (phone && !PHONE_REGEX.test(phone)) errs.phone = 'Số điện thoại không hợp lệ';
    if (form.address.length > 255) errs.address = 'Địa chỉ tối đa 255 ký tự';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      // UpdateProfileRequest của BE: { fullName, phone, address, avatar, publicId } (không còn username)
      const updated = await updateProfile({
        fullName: form.fullName.trim(),
        phone: form.phone.replace(/\s/g, ''), // rỗng sẽ được bỏ khỏi request (BE từ chối "" vì sai pattern)
        address: form.address.trim(),
        // KHÔNG gửi avatar/publicId ở đây: BE chỉ đổi ảnh khi có avatar (và bắt buộc kèm publicId),
        // còn field null thì BE bỏ qua nên ảnh hiện tại được giữ nguyên.
      });
      updateUser(updated);
      toast.success('Cập nhật thành công', 'Thông tin cá nhân của bạn đã được lưu.');
    } catch (err) {
      const { message, fieldErrors } = parseApiError(err);
      const fe = Object.fromEntries(Object.entries(fieldErrors).filter(([k]) => k in form));
      if (Object.keys(fe).length) setErrors(fe);
      toast.error('Cập nhật thất bại', message);
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setForm(toForm(user));
    setErrors({});
  };

  // Chọn ảnh -> upload lên Cloudinary -> lưu url + publicId vào BE (PUT /users/update)
  const handlePickAvatar = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // cho phép chọn lại đúng file đó lần sau
    if (!file) return;

    if (!ACCEPTED_TYPES.includes(file.type)) {
      return toast.error('Ảnh không hợp lệ', 'Chỉ nhận ảnh JPG hoặc PNG.');
    }
    if (file.size > MAX_AVATAR_BYTES) {
      return toast.error('Ảnh quá lớn', 'Dung lượng tối đa 2MB.');
    }

    const previewUrl = URL.createObjectURL(file);
    setPreview(previewUrl);
    setUploading(true);
    const cleanup = () => {
      URL.revokeObjectURL(previewUrl);
      setPreview(null);
      setUploading(false);
    };

    let uploaded;
    try {
      uploaded = await uploadImage(file);
    } catch (err) {
      toast.error('Tải ảnh thất bại', err.message);
      return cleanup();
    }

    try {
      // Chỉ gửi avatar + publicId; BE bỏ qua các field null nên không đụng tới tên/SĐT/địa chỉ
      const updated = await updateProfile({ avatar: uploaded.path, publicId: uploaded.publicId });
      updateUser({ ...updated, avatar: updated?.avatar || uploaded.url });
      toast.success('Đã đổi ảnh đại diện');
    } catch (err) {
      toast.error('Lưu ảnh thất bại', parseApiError(err).message);
    }
    cleanup();
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      <AccountCard
        title="Thông tin cá nhân"
        description="Quản lý thông tin để mua sắm và nhận hàng nhanh hơn."
        footer={
          <>
            <Button variant="secondary" onClick={handleCancel}>Hủy</Button>
            <Button type="submit" loading={saving}>Lưu thay đổi</Button>
          </>
        }
      >
        <div className="mb-6 flex items-center gap-4">
          <Avatar src={preview || user?.avatar} name={user?.fullName || user?.email} className="h-[88px] w-[88px] text-3xl" />
          <div>
            <input ref={fileRef} type="file" accept="image/jpeg,image/png" className="hidden" onChange={handlePickAvatar} />
            <Button
              variant="secondary"
              size="s"
              icon={Camera}
              loading={uploading}
              disabled={!CLOUDINARY_ENABLED}
              title={CLOUDINARY_ENABLED ? undefined : 'Chưa cấu hình Cloudinary trong file .env'}
              onClick={() => fileRef.current?.click()}
            >
              {uploading ? 'Đang tải lên…' : 'Đổi ảnh'}
            </Button>
            <p className="mt-2 text-xs text-gray-500">JPG hoặc PNG, tối đa 2MB</p>
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <TextField id="fullName" name="fullName" label="Họ và tên" placeholder="Nhập họ và tên"
            value={form.fullName} onChange={handleChange} error={errors.fullName} />
          <TextField id="email" label="Email" value={user?.email || ''} disabled readOnly />
          <TextField id="phone" name="phone" type="tel" label="Số điện thoại" placeholder="0901 234 567"
            value={form.phone} onChange={handleChange} error={errors.phone} />
          <TextField id="createAt" label="Ngày tạo tài khoản" value={formatDateTime(user?.createAt)} disabled readOnly />
          <div className="sm:col-span-2">
            <TextArea id="address" name="address" label="Địa chỉ" placeholder="Số nhà, đường, phường, quận, thành phố"
              value={form.address} onChange={handleChange} />
            {errors.address && <p className="mt-1.5 text-xs text-red-600">{errors.address}</p>}
          </div>
          <div className="sm:col-span-2">
            <p className="mb-1.5 text-sm font-medium text-gray-900">Vai trò</p>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-green-100 px-3 py-1 text-xs font-medium text-green-700">
              <span className="h-1.5 w-1.5 rounded-full bg-green-600" />
              {ROLE_LABEL[user?.role] || user?.role || 'Khách hàng'}
            </span>
          </div>
        </div>
      </AccountCard>
    </form>
  );
}