import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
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
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const emailForm = useForm({ resolver: zodResolver(forgotEmailSchema), mode: 'onTouched', defaultValues: { email: '' } });
  const resetForm = useForm({
    resolver: zodResolver(resetPasswordSchema),
    mode: 'onTouched',
    defaultValues: { code: '', newPassword: '', confirm: '' },
  });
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
      toast.success('Đặt lại mật khẩu thành công, hãy đăng nhập');
      navigate(`/login?email=${encodeURIComponent(email)}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const codeReg = resetForm.register('code');

  return (
    <AuthShell
      title="Quên mật khẩu"
      subtitle={step === 1 ? 'Nhập email đã đăng ký, chúng tôi sẽ gửi mã đặt lại mật khẩu.' : `Nhập mã đã gửi tới ${email} và mật khẩu mới.`}
      note="Quên mật khẩu không sao. Mã xác thực gửi về email là đủ."
    >
      {step === 1 ? (
        <form onSubmit={emailForm.handleSubmit(sendCode)} className="flex flex-col gap-4" noValidate>
          {error && <Alert tone="bad">{error}</Alert>}
          <Field label="Email" htmlFor="email" error={e1.email?.message}>
            <Input id="email" type="email" autoComplete="email" required {...emailForm.register('email')} />
          </Field>
          <Button type="submit" size="lg" loading={loading}>
            Gửi mã
          </Button>
          <Link to="/login" className="text-center text-violet hover:underline">
            Quay lại đăng nhập
          </Link>
        </form>
      ) : (
        <form onSubmit={resetForm.handleSubmit(reset)} className="flex flex-col gap-4" noValidate>
          <DevMailHint />
          {error && <Alert tone="bad">{error}</Alert>}
          <Field label="Mã OTP" htmlFor="code" error={e2.code?.message}>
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
          <Field label="Mật khẩu mới" hint="Tối thiểu 6 ký tự" htmlFor="np" error={e2.newPassword?.message}>
            <Input id="np" type="password" autoComplete="new-password" {...resetForm.register('newPassword')} />
          </Field>
          <Field label="Nhập lại mật khẩu mới" htmlFor="cf" error={e2.confirm?.message}>
            <Input id="cf" type="password" autoComplete="new-password" {...resetForm.register('confirm')} />
          </Field>
          <Button type="submit" size="lg" loading={loading}>
            Đặt lại mật khẩu
          </Button>
        </form>
      )}
    </AuthShell>
  );
}
