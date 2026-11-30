// @ts-check
// ============================================================
//  Luật kiểm tra form phía trình duyệt (zod), viết khớp với DTO của backend
//  (backend/src/**/**.dto.ts) để báo lỗi ngay dưới từng ô, trước khi gọi API.
//  Backend vẫn kiểm tra lại — đây chỉ là lớp kiểm tra sớm cho người dùng.
//  Câu báo lỗi lấy từ i18n lúc kiểm tra nên đổi ngôn ngữ là đổi theo.
// ============================================================
import { z } from 'zod';
import i18n from '../i18n';

const PHONE = /^0\d{9,10}$/;
/** Câu báo lỗi dịch theo ngôn ngữ hiện tại (zod 4 cho phép error là hàm) */
/** @param {string} key @param {Record<string, unknown>} [opts] */
const msg = (key, opts) => ({ error: () => String(i18n.t(`validation.${key}`, opts)) });
/** @param {number} n */
const vnd = (n) => `${new Intl.NumberFormat('vi-VN').format(n)}đ`;

export const email = z.string().trim().min(1, msg('emailRequired')).email(msg('emailInvalid')).max(191, msg('emailInvalid'));
export const password = z.string().min(6, msg('passwordMin')).max(64, msg('passwordMax'));
export const fullName = z.string().trim().min(2, msg('fullName')).max(120, msg('fullName'));
/** Số điện thoại không bắt buộc: để trống thì bỏ qua */
export const optionalPhone = z
  .string()
  .trim()
  .refine((v) => v === '' || PHONE.test(v), msg('phone'));
export const otp = z.string().regex(/^\d{6}$/, msg('otp'));

/** @param {string} field */
const samePassword = (field) => /** @param {Record<string, unknown>} d */ (d) => d[field] === d.confirm;
const mismatch = { ...msg('mismatch'), path: ['confirm'] };

export const loginSchema = z.object({ email, password: z.string().min(1, msg('passwordRequired')) });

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
  .object({ oldPassword: z.string().min(1, msg('oldPasswordRequired')), newPassword: password, confirm: z.string() })
  .refine(samePassword('newPassword'), mismatch)
  .refine((d) => d.oldPassword !== d.newPassword, { ...msg('samePassword'), path: ['newPassword'] });

/**
 * Rút tiền: số tiền tối thiểu và tối đa phụ thuộc số dư nên tạo schema theo tham số
 * @param {{ min: number, max: number }} limits
 */
export const withdrawSchema = ({ min, max }) =>
  z.object({
    amount: z.coerce
      .number(msg('amountRequired'))
      .int(msg('amountInt'))
      .min(min, msg('amountMin', { value: vnd(min) }))
      .max(max, msg('amountMax', { value: vnd(max) })),
    bankName: z.string().trim().min(2, msg('bankName')).max(100, msg('bankName')),
    bankAccount: z
      .string()
      .trim()
      .regex(/^\d{6,20}$/, msg('bankAccount')),
    accountHolder: z.string().trim().min(2, msg('accountHolder')).max(120, msg('accountHolder')),
  });
