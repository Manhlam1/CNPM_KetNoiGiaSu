import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAppForm } from '../../lib/useAppForm';
import { loginSchema } from '../../lib/schemas';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { authApi } from '../../api/accountApi';
import { AuthShell } from '../../components/layout/AuthShell';
import { Alert, Button, Field, Input } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { safeNext } from '../../components/RequireAuth';

const DEMO = [
  ['STUDENT', 'hocvien@tutorhub.vn'],
  ['TUTOR', 'giasu@tutorhub.vn'],
  ['ADMIN', 'admin@tutorhub.vn'],
];

export function LoginPage() {
  const { signIn } = useAuth();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const {
    register,
    handleSubmit,
    setValue,
    getValues,
    formState: { errors },
  } = useAppForm(loginSchema, { defaultValues: { email: params.get('email') || '', password: '' } });
  const [error, setError] = useState('');
  const [errorCode, setErrorCode] = useState(null);
  const [loading, setLoading] = useState(false);

  const submit = async (form) => {
    setError('');
    setLoading(true);
    try {
      const res = await authApi.login(form.email, form.password);
      signIn(res);
      navigate(safeNext(params.get('next')), { replace: true });
    } catch (err) {
      setError(err.message);
      setErrorCode(err.errorCode);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title={t('login.title')} subtitle={t('login.subtitle')}>
      <form onSubmit={handleSubmit(submit)} className="flex flex-col gap-4" noValidate>
        {error && (
          <Alert tone="bad">
            {error}
            {errorCode === 'EMAIL_NOT_VERIFIED' && (
              <>
                {' '}
                <Link className="font-semibold underline" to={`/verify-otp?email=${encodeURIComponent(getValues('email'))}&resend=1`}>
                  {t('login.verifyNow')}
                </Link>
              </>
            )}
          </Alert>
        )}
        <Field label="Email" htmlFor="email" error={errors.email?.message}>
          <Input id="email" type="email" autoComplete="email" required {...register('email')} />
        </Field>
        <Field label={t('login.password')} htmlFor="password" error={errors.password?.message}>
          <Input id="password" type="password" autoComplete="current-password" required {...register('password')} />
        </Field>
        <div className="flex items-center justify-between text-sm">
          <Link to="/forgot-password" className="text-violet hover:underline">
            {t('login.forgot')}
          </Link>
        </div>
        <Button type="submit" size="lg" loading={loading}>
          {t('common.login')}
        </Button>
        <p className="text-center text-ink-soft">
          {t('login.noAccount')}{' '}
          <Link to="/register" className="font-semibold text-violet hover:underline">
            {t('common.register')}
          </Link>
        </p>
      </form>
      <div className="mt-8 rounded-[var(--radius-md)] border border-dashed border-line p-4 text-sm">
        <p className="font-medium text-ink-soft">{t('login.demoTitle')}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {DEMO.map(([role, email]) => (
            <button
              key={email}
              type="button"
              onClick={() => {
                setValue('email', email, { shouldValidate: true });
                setValue('password', '123456', { shouldValidate: true });
              }}
              className="rounded-full border border-line bg-surface px-3 py-1 text-ink-soft hover:border-violet hover:text-violet"
            >
              {t(`role.${role}`)}
            </button>
          ))}
        </div>
      </div>
    </AuthShell>
  );
}
