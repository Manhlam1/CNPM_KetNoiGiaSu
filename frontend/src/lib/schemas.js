// ============================================================
//  Luật kiểm tra form phía trình duyệt (zod), viết khớp với DTO của backend
//  (backend/src/**/**.dto.ts) để báo lỗi ngay dưới từng ô, trước khi gọi API.
//  Backend vẫn kiểm tra lại — đây chỉ là lớp kiểm tra sớm cho người dùng.
// ============================================================
import { z } from 'zod';

const PHONE = /^0\d{9,10}$/;

export const email = z.string().trim().min(1, 'Nhập email').email('Email không hợp lệ').max(191);
export const password = z.string().min(6, 'Mật khẩu tối thiểu 6 ký tự').max(64, 'Mật khẩu tối đa 64 ký tự');
export const fullName = z.string().trim().min(2, 'Họ tên từ 2 đến 120 ký tự').max(120, 'Họ tên từ 2 đến 120 ký tự');
/** Số điện thoại không bắt buộc: để trống thì bỏ qua */
export const optionalPhone = z
  .string()
  .trim()
  .refine((v) => v === '' || PHONE.test(v), 'Số điện thoại không hợp lệ (10-11 số, bắt đầu bằng 0)');
export const otp = z.string().regex(/^\d{6}$/, 'Mã OTP gồm 6 chữ số');

const samePassword = (field) => (d) => d[field] === d.confirm;
const mismatch = { message: 'Mật khẩu nhập lại không khớp', path: ['confirm'] };

export const loginSchema = z.object({ email, password: z.string().min(1, 'Nhập mật khẩu') });

export const registerSchema = z
  .object({
    role: z.enum(['STUDENT', 'TUTOR']),
    fullName,
    email,
    phone: optionalPhone,
    password,
    confirm: z.string(),
  })
  .refine(samePassword('password'), mismatch);

export const forgotEmailSchema = z.object({ email });

export const resetPasswordSchema = z.object({ code: otp, newPassword: password, confirm: z.string() }).refine(samePassword('newPassword'), mismatch);

export const profileSchema = z.object({ fullName, phone: optionalPhone });

export const changePasswordSchema = z
  .object({ oldPassword: z.string().min(1, 'Nhập mật khẩu hiện tại'), newPassword: password, confirm: z.string() })
  .refine(samePassword('newPassword'), mismatch)
  .refine((d) => d.oldPassword !== d.newPassword, { message: 'Mật khẩu mới phải khác mật khẩu hiện tại', path: ['newPassword'] });

/** Rút tiền: số tiền tối thiểu và tối đa phụ thuộc số dư nên tạo schema theo tham số */
export const withdrawSchema = ({ min, max }) =>
  z.object({
    amount: z.coerce
      .number({ message: 'Nhập số tiền' })
      .int('Số tiền phải là số nguyên đồng')
      .min(min, `Tối thiểu ${new Intl.NumberFormat('vi-VN').format(min)}đ`)
      .max(max, `Tối đa bằng số dư rút được (${new Intl.NumberFormat('vi-VN').format(max)}đ)`),
    bankName: z.string().trim().min(2, 'Tên ngân hàng từ 2 đến 100 ký tự').max(100, 'Tên ngân hàng từ 2 đến 100 ký tự'),
    bankAccount: z
      .string()
      .trim()
      .regex(/^\d{6,20}$/, 'Số tài khoản gồm 6-20 chữ số'),
    accountHolder: z.string().trim().min(2, 'Tên chủ tài khoản từ 2 đến 120 ký tự').max(120, 'Tên chủ tài khoản từ 2 đến 120 ký tự'),
  });
