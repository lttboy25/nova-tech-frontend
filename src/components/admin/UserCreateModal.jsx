import { useState } from 'react';
import Modal from './Modal';
import Button from '../Button';
import TextField from '../TextField';
import { createUser } from '../../service/userService';
import { EMAIL_REGEX, PHONE_REGEX } from '../../utils/format';
import { isPasswordValid } from '../../utils/password';
import { ERROR_CODE, parseApiError } from '../../utils/apiError';

const EMPTY = { fullName: '', email: '', phone: '', address: '', password: '', role: 'CUSTOMER' };

// BE chỉ có đăng ký công khai (/auth/register, /auth/register-manager) nên "Thêm tài khoản" gọi các API này
export default function UserCreateModal({ open, onClose, onCreated }) {
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    setErrors((er) => ({ ...er, [k]: undefined }));
  };

  const close = () => {
    if (busy) return;
    setForm(EMPTY);
    setErrors({});
    setFormError('');
    onClose();
  };

  const validate = () => {
    const er = {};
    if (!form.fullName.trim()) er.fullName = 'Vui lòng nhập họ tên.';
    if (!EMAIL_REGEX.test(form.email.trim())) er.email = 'Email không hợp lệ.';
    if (!PHONE_REGEX.test(form.phone.replace(/\s/g, ''))) er.phone = 'Số điện thoại không hợp lệ.';
    if (!isPasswordValid(form.password)) er.password = 'Mật khẩu ≥ 8 ký tự, có chữ hoa và số.';
    setErrors(er);
    return Object.keys(er).length === 0;
  };

  const submit = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!validate()) return;
    setBusy(true);
    try {
      await createUser({
        ...form,
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        phone: form.phone.replace(/\s/g, ''),
        address: form.address.trim(),
      });
      setForm(EMPTY);
      onCreated(form);
    } catch (err) {
      const { code, message } = parseApiError(err);
      if (code === ERROR_CODE.USER_EXISTED) setErrors({ email: 'Email này đã được sử dụng.' });
      else setFormError(message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} title="Thêm tài khoản" onClose={close} busy={busy}>
      <form onSubmit={submit} noValidate className="space-y-4">
        {formError && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</p>}
        <TextField id="u-name" label="Họ và tên" value={form.fullName} onChange={set('fullName')} error={errors.fullName} autoFocus />
        <TextField id="u-email" label="Email" type="email" value={form.email} onChange={set('email')} error={errors.email} />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField id="u-phone" label="Số điện thoại" value={form.phone} onChange={set('phone')} error={errors.phone} />
          <div>
            <label htmlFor="u-role" className="mb-1.5 block text-sm font-medium text-gray-900">Vai trò</label>
            <select
              id="u-role"
              value={form.role}
              onChange={set('role')}
              className="h-10 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm outline-none focus:border-green-600 focus:ring-2 focus:ring-green-500/25"
            >
              <option value="CUSTOMER">Customer</option>
              <option value="MANAGER">Manager</option>
            </select>
          </div>
        </div>
        <TextField id="u-address" label="Địa chỉ" value={form.address} onChange={set('address')} />
        <TextField id="u-pass" label="Mật khẩu" type="password" value={form.password} onChange={set('password')} error={errors.password} autoComplete="new-password" />
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={close} disabled={busy}>Hủy</Button>
          <Button type="submit" loading={busy}>Tạo tài khoản</Button>
        </div>
      </form>
    </Modal>
  );
}
