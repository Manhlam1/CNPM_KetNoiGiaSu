import { afterEach, describe, expect, it } from 'vitest';
import i18n from '../i18n';
import { changePasswordSchema, loginSchema, registerSchema, withdrawSchema } from './schemas';

const firstError = (schema, data) => {
  const r = schema.safeParse(data);
  if (r.success) return null;
  const out = {};
  for (const i of r.error.issues) out[i.path.join('.')] ??= i.message; // giống zodResolver: lấy lỗi đầu tiên của mỗi ô
  return out;
};

describe('schemas', () => {
  afterEach(() => i18n.changeLanguage('vi'));

  it('đăng nhập: báo thiếu email và mật khẩu', () => {
    expect(firstError(loginSchema, { email: '', password: '' })).toEqual({ email: 'Nhập email', password: 'Nhập mật khẩu' });
  });

  it('đăng ký: số điện thoại để trống thì bỏ qua, sai định dạng thì báo; mật khẩu nhập lại phải khớp', () => {
    const base = { role: 'STUDENT', fullName: 'Lê An', email: 'an@x.vn', phone: '', password: '123456', confirm: '123456' };
    expect(firstError(registerSchema, base)).toBeNull();
    const e = firstError(registerSchema, { ...base, phone: '123', confirm: 'x' });
    expect(e.phone).toMatch(/Số điện thoại/);
    expect(e.confirm).toBe('Mật khẩu nhập lại không khớp');
  });

  it('đổi mật khẩu: mật khẩu mới phải khác mật khẩu cũ', () => {
    const e = firstError(changePasswordSchema, { oldPassword: '123456', newPassword: '123456', confirm: '123456' });
    expect(e.newPassword).toMatch(/khác/);
  });

  it('rút tiền: giới hạn theo số dư', () => {
    const s = withdrawSchema({ min: 100000, max: 250000 });
    const ok = { amount: '200000', bankName: 'VCB', bankAccount: '0123456', accountHolder: 'LE AN' };
    expect(s.parse(ok).amount).toBe(200000);
    expect(firstError(s, { ...ok, amount: '300000' }).amount).toMatch(/250\.000đ/);
  });

  it('câu báo lỗi đổi theo ngôn ngữ', async () => {
    await i18n.changeLanguage('en');
    expect(firstError(loginSchema, { email: 'abc', password: '' }).email).toBe('Invalid email');
  });
});
