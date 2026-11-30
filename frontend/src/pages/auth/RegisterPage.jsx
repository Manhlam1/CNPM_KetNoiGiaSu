import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAppForm } from '../../lib/useAppForm';
import { registerSchema } from '../../lib/schemas';
import { saveMailboxTicket } from '../../lib/mailbox';
import { Link, useNavigate } from 'react-router-dom';
import { GraduationCap, Presentation } from 'lucide-react';
import { authApi } from '../../api/accountApi';
import { AuthShell } from '../../components/layout/AuthShell';
import { Alert, Button, Field, Input, cx } from '../../components/ui';

const ROLES = [
  { value: 'STUDENT', label: 'register.studentLabel', desc: 'register.studentDesc', icon: GraduationCap },
  { value: 'TUTOR', label: 'register.tutorLabel', desc: 'register.tutorDesc', icon: Presentation },
];

export function RegisterPage() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useAppForm(registerSchema, { defaultValues: { role: 'STUDENT', fullName: '', email: '', phone: '', password: '', confirm: '' } });
  const role = watch('role');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (form) => {
    setError('');
    setLoading(true);
    try {
      const body = { role: form.role, fullName: form.fullName, email: form.email, password: form.password };
      if (form.phone.trim()) body.phone = form.phone.trim();
      const r = await authApi.register(body);
      saveMailboxTicket(r.data?.mailboxTicket);
      navigate(`/verify-otp?email=${encodeURIComponent(form.email.trim().toLowerCase())}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title={t('register.title')} subtitle={t('register.subtitle')}>
      <form onSubmit={handleSubmit(submit)} className="flex flex-col gap-4" noValidate>
        {error && <Alert tone="bad">{error}</Alert>}
        <fieldset className="grid grid-cols-2 gap-3">
          <legend className="mb-1.5 text-sm font-medium text-ink-soft">{t('register.purpose')}</legend>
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
                <div className="mt-1.5 font-semibold">{t(r.label)}</div>
                <div className="text-sm text-ink-soft">{t(r.desc)}</div>
              </label>
            );
          })}
        </fieldset>
        <Field label={t('register.fullName')} error={errors.fullName?.message} htmlFor="fullName">
          <Input id="fullName" {...register('fullName')} autoComplete="name" />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Email" error={errors.email?.message} htmlFor="email">
            <Input id="email" type="email" {...register('email')} autoComplete="email" />
          </Field>
          <Field label={t('register.phone')} error={errors.phone?.message} hint={t('common.optional')} htmlFor="phone">
            <Input id="phone" {...register('phone')} autoComplete="tel" placeholder="0912345678" />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t('register.password')} error={errors.password?.message} hint={t('common.min6')} htmlFor="password">
            <Input id="password" type="password" {...register('password')} autoComplete="new-password" />
          </Field>
          <Field label={t('register.confirm')} error={errors.confirm?.message} htmlFor="confirm">
            <Input id="confirm" type="password" {...register('confirm')} autoComplete="new-password" />
          </Field>
        </div>
        <Button type="submit" size="lg" loading={loading}>
          {t('register.submit')}
        </Button>
        <p className="text-center text-ink-soft">
          {t('register.hasAccount')}{' '}
          <Link to="/login" className="font-semibold text-violet hover:underline">
            {t('common.login')}
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
