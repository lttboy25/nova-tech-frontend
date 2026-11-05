import { useEffect, useState } from 'react';
import { Camera } from 'lucide-react';
import AccountCard from '../components/AccountCard';
import Button from '../components/Button';
import TextField from '../components/TextField';
import TextArea from '../components/TextArea';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../context/ToastContext';
import { updateProfile } from '../service/userService';
import { parseApiError } from '../utils/apiError';
import { formatDateTime, getInitials, PHONE_REGEX } from '../utils/format';

const ROLE_LABEL = { CUSTOMER: 'Khách hàng', MANAGER: 'Quản trị viên' };

const toForm = (u) => ({ fullName: u?.fullName || '', phone: u?.phone || '', address: u?.address || '' });

export default function ProfilePage() {
  const { user, updateUser } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState(toForm(user));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => setForm(toForm(user)), [user]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    setErrors((errs) => ({ ...errs, [name]: undefined }));
  };

  const validate = () => {
    const errs = {};
    if (!form.fullName.trim()) errs.fullName = 'Vui lòng nhập họ và tên';
    const phone = form.phone.replace(/\s/g, '');
    if (phone && !PHONE_REGEX.test(phone)) errs.phone = 'Số điện thoại không hợp lệ';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      const updated = await updateProfile({
        fullName: form.fullName.trim(),
        // BE ghi đè username bằng giá trị gửi lên -> luôn gửi giá trị hợp lệ
        username: user?.username || (user?.email || '').split('@')[0],
        phone: form.phone.replace(/\s/g, ''),
        address: form.address.trim(),
      });
      updateUser(updated);
      toast.success('Cập nhật thành công', 'Thông tin cá nhân của bạn đã được lưu.');
    } catch (err) {
      toast.error('Cập nhật thất bại', parseApiError(err).message);
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setForm(toForm(user));
    setErrors({});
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
          <span className="flex h-[88px] w-[88px] items-center justify-center rounded-full bg-green-100 text-3xl font-semibold text-green-700">
            {getInitials(user?.fullName || user?.email)}
          </span>
          <div>
            {/* BE chưa có API upload avatar */}
            <Button variant="secondary" size="s" icon={Camera} disabled title="Tính năng sẽ sớm có">Đổi ảnh</Button>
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
          <TextArea id="address" name="address" label="Địa chỉ" className="sm:col-span-2" placeholder="Số nhà, đường, phường, quận, thành phố"
            value={form.address} onChange={handleChange} />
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
