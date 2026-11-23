import { useState } from 'react';
import AccountCard from '../components/AccountCard';
import Button from '../components/Button';
import TextField from '../components/TextField';
import PasswordStrength from '../components/PasswordStrength';
import { useToast } from '../context/ToastContext';
import { changePassword } from '../service/userService';
import { ERROR_CODE, parseApiError } from '../utils/apiError';
import { isPasswordValid } from '../utils/password';

const INITIAL = { oldPassword: '', newPassword: '', confirm: '' };

export default function ChangePasswordPage() {
  const toast = useToast();
  const [form, setForm] = useState(INITIAL);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    setErrors((errs) => ({ ...errs, [name]: undefined }));
  };

  const validate = () => {
    const errs = {};
    if (!form.oldPassword) errs.oldPassword = 'Vui lòng nhập mật khẩu hiện tại';
    if (!form.newPassword) errs.newPassword = 'Vui lòng nhập mật khẩu mới';
    else if (!isPasswordValid(form.newPassword)) errs.newPassword = 'Mật khẩu mới chưa đáp ứng yêu cầu bên dưới';
    if (!form.confirm) errs.confirm = 'Vui lòng nhập lại mật khẩu mới';
    else if (form.confirm !== form.newPassword) errs.confirm = 'Mật khẩu nhập lại không khớp';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      await changePassword({ oldPassword: form.oldPassword, newPassword: form.newPassword });
      toast.success('Đổi mật khẩu thành công', 'Mật khẩu của bạn đã được cập nhật.');
      setForm(INITIAL);
    } catch (err) {
      const { code, message, field, fieldErrors } = parseApiError(err);
      const fe = {};
      ['oldPassword', 'newPassword'].forEach((k) => { if (fieldErrors[k]) fe[k] = fieldErrors[k]; });
      if (field === 'password') setErrors({ newPassword: message }); // vd mật khẩu mới quá yếu
      else if (Object.keys(fe).length) setErrors(fe);
      else if (code === 400 || code === ERROR_CODE.INVALID_PASSWORD) setErrors({ oldPassword: 'Mật khẩu hiện tại không đúng' });
      else toast.error('Đổi mật khẩu thất bại', message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <AccountCard title="Đổi mật khẩu" description="Dùng mật khẩu mạnh và không trùng với mật khẩu ở nơi khác.">
      <form onSubmit={handleSubmit} noValidate className="max-w-[480px] space-y-5">
        <TextField id="oldPassword" name="oldPassword" type="password" label="Mật khẩu hiện tại" placeholder="Nhập mật khẩu hiện tại"
          autoComplete="current-password" value={form.oldPassword} onChange={handleChange} error={errors.oldPassword} />
        <div>
          <TextField id="newPassword" name="newPassword" type="password" label="Mật khẩu mới" placeholder="Tạo mật khẩu mới"
            autoComplete="new-password" value={form.newPassword} onChange={handleChange} error={errors.newPassword} />
          <PasswordStrength password={form.newPassword} />
        </div>
        <TextField id="confirm" name="confirm" type="password" label="Nhập lại mật khẩu mới" placeholder="Nhập lại mật khẩu mới"
          autoComplete="new-password" value={form.confirm} onChange={handleChange} error={errors.confirm} />
        <Button type="submit" size="l" loading={saving}>Cập nhật mật khẩu</Button>
      </form>
    </AccountCard>
  );
}