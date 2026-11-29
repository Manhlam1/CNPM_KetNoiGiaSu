import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { registerSchema } from '../../lib/schemas';
import { Link, useNavigate } from 'react-router-dom';
import { GraduationCap, Presentation } from 'lucide-react';
import { authApi } from '../../api/accountApi';
import { AuthShell } from '../../components/layout/AuthShell';
import { Alert, Button, Field, Input, cx } from '../../components/ui';

const ROLES = [
  { value: 'STUDENT', label: 'Tôi muốn học', desc: 'Tìm gia sư, đặt lịch và thanh toán an toàn', icon: GraduationCap },
  { value: 'TUTOR', label: 'Tôi muốn dạy', desc: 'Tạo hồ sơ, mở lịch trống và nhận học viên', icon: Presentation },
];

export function RegisterPage() {
  const navigate = useNavigate();
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(registerSchema),
    mode: 'onTouched', // báo lỗi khi rời khỏi ô, sau đó báo ngay khi gõ
    defaultValues: { role: 'STUDENT', fullName: '', email: '', phone: '', password: '', confirm: '' },
  });
  const role = watch('role');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (form) => {
    setError('');
    setLoading(true);
    try {
      const body = { role: form.role, fullName: form.fullName, email: form.email, password: form.password };
      if (form.phone.trim()) body.phone = form.phone.trim();
      await authApi.register(body);
      navigate(`/verify-otp?email=${encodeURIComponent(form.email.trim().toLowerCase())}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title="Tạo tài khoản" subtitle="Mã xác thực sẽ được gửi tới email của bạn.">
      <form onSubmit={handleSubmit(submit)} className="flex flex-col gap-4" noValidate>
        {error && <Alert tone="bad">{error}</Alert>}
        <fieldset className="grid grid-cols-2 gap-3">
          <legend className="mb-1.5 text-sm font-medium text-ink-soft">Bạn đến TutorHub để</legend>
          {ROLES.map((r) => {
            const Icon = r.icon;
            const on = role === r.value;
            return (
              <label
                key={r.value}
                className={cx(
                  'cursor-pointer rounded-[var(--radius-md)] border p-3 transition-colors',
                  on ? 'border-violet bg-violet-tint' : 'border-line bg-surface hover:border-ink-soft/40',
                )}
              >
                <input type="radio" name="role" value={r.value} {...register('role')} className="sr-only" />
                <Icon className={cx('size-5', on ? 'text-violet' : 'text-muted')} />
                <div className="mt-1.5 font-semibold">{r.label}</div>
                <div className="text-sm text-ink-soft">{r.desc}</div>
              </label>
            );
          })}
        </fieldset>
        <Field label="Họ và tên" error={errors.fullName?.message} htmlFor="fullName">
          <Input id="fullName" {...register('fullName')} autoComplete="name" />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Email" error={errors.email?.message} htmlFor="email">
            <Input id="email" type="email" {...register('email')} autoComplete="email" />
          </Field>
          <Field label="Số điện thoại" error={errors.phone?.message} hint="Không bắt buộc" htmlFor="phone">
            <Input id="phone" {...register('phone')} autoComplete="tel" placeholder="0912345678" />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Mật khẩu" error={errors.password?.message} hint="Tối thiểu 6 ký tự" htmlFor="password">
            <Input id="password" type="password" {...register('password')} autoComplete="new-password" />
          </Field>
          <Field label="Nhập lại mật khẩu" error={errors.confirm?.message} htmlFor="confirm">
            <Input id="confirm" type="password" {...register('confirm')} autoComplete="new-password" />
          </Field>
        </div>
        <Button type="submit" size="lg" loading={loading}>
          Tạo tài khoản
        </Button>
        <p className="text-center text-ink-soft">
          Đã có tài khoản?{' '}
          <Link to="/login" className="font-semibold text-violet hover:underline">
            Đăng nhập
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
