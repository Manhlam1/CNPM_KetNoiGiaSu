import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAppForm } from '../../lib/useAppForm';
import { Link, useNavigate } from 'react-router-dom';
import { authApi } from '../../api/accountApi';
import { DevMailHint } from '../../components/DevMailHint';
import { AuthShell } from '../../components/layout/AuthShell';
import { Alert, Button, Field, Input } from '../../components/ui';
import { useToast } from '../../context/ToastContext';
import { forgotEmailSchema, resetPasswordSchema } from '../../lib/schemas';

export function ForgotPasswordPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const { t } = useTranslation();
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const emailForm = useAppForm(forgotEmailSchema, { defaultValues: { email: '' } });
  const resetForm = useAppForm(resetPasswordSchema, { defaultValues: { code: '', newPassword: '', confirm: '' } });
  const e1 = emailForm.formState.errors;
  const e2 = resetForm.formState.errors;

  const sendCode = async (form) => {
    setError('');
    setLoading(true);
    try {
      await authApi.forgotPassword(form.email);
      setEmail(form.email);
      setStep(2);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const reset = async (form) => {
    setError('');
    setLoading(true);
    try {
      await authApi.resetPassword({ email, code: form.code, newPassword: form.newPassword });
      toast.success(t('forgot.done'));
      navigate(`/login?email=${encodeURIComponent(email)}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const codeReg = resetForm.register('code');

  return (
    <AuthShell title={t('forgot.title')} subtitle={step === 1 ? t('forgot.subtitle1') : t('forgot.subtitle2', { email })} note={t('forgot.note')}>
      {step === 1 ? (
        <form onSubmit={emailForm.handleSubmit(sendCode)} className="flex flex-col gap-4" noValidate>
          {error && <Alert tone="bad">{error}</Alert>}
          <Field label="Email" htmlFor="email" error={e1.email?.message}>
            <Input id="email" type="email" autoComplete="email" required {...emailForm.register('email')} />
          </Field>
          <Button type="submit" size="lg" loading={loading}>
            {t('forgot.send')}
          </Button>
          <Link to="/login" className="text-center text-violet hover:underline">
            {t('forgot.back')}
          </Link>
        </form>
      ) : (
        <form onSubmit={resetForm.handleSubmit(reset)} className="flex flex-col gap-4" noValidate>
          <DevMailHint purpose="reset" />
          {error && <Alert tone="bad">{error}</Alert>}
          <Field label={t('forgot.code')} htmlFor="code" error={e2.code?.message}>
            <Input
              id="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              {...codeReg}
              onChange={(e) => {
                e.target.value = e.target.value.replace(/\D/g, '');
                codeReg.onChange(e);
              }}
            />
          </Field>
          <Field label={t('forgot.newPassword')} hint={t('common.min6')} htmlFor="np" error={e2.newPassword?.message}>
            <Input id="np" type="password" autoComplete="new-password" {...resetForm.register('newPassword')} />
          </Field>
          <Field label={t('forgot.confirm')} htmlFor="cf" error={e2.confirm?.message}>
            <Input id="cf" type="password" autoComplete="new-password" {...resetForm.register('confirm')} />
          </Field>
          <Button type="submit" size="lg" loading={loading}>
            {t('forgot.submit')}
          </Button>
        </form>
      )}
    </AuthShell>
  );
}
