import { useRef } from 'react';
import { Camera } from 'lucide-react';
import { useAppForm } from '../../lib/useAppForm';
import { profileApi } from '../../api/accountApi';
import { Avatar, Button, Field, Input, PageHeader, Panel, Badge } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { ROLE } from '../../utils/labels';
import { date } from '../../utils/format';
import { changePasswordSchema, profileSchema } from '../../lib/schemas';

export function ProfilePage() {
  const { user, setUser, signIn } = useAuth();
  const toast = useToast();
  const fileRef = useRef(null);
  const infoForm = useAppForm(profileSchema, { defaultValues: { fullName: user.fullName, phone: user.phone || '' } });
  const pwForm = useAppForm(changePasswordSchema, { defaultValues: { oldPassword: '', newPassword: '', confirm: '' } });
  const ie = infoForm.formState.errors;
  const pe = pwForm.formState.errors;

  const saveInfo = async (form) => {
    try {
      const body = { fullName: form.fullName };
      if (form.phone) body.phone = form.phone;
      const updated = await profileApi.update(body);
      setUser(updated);
      infoForm.reset({ fullName: updated.fullName, phone: updated.phone || '' });
      toast.success('Đã lưu thông tin');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const savePw = async (form) => {
    try {
      const { data, message } = await profileApi.changePassword({ oldPassword: form.oldPassword, newPassword: form.newPassword });
      // Đổi mật khẩu làm mọi token cũ hết hiệu lực; backend trả token mới cho thiết bị này
      if (data?.token) signIn({ token: data.token, user: data.user });
      toast.success(message || 'Đã đổi mật khẩu');
      pwForm.reset();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const onAvatar = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      setUser(await profileApi.uploadAvatar(f));
      toast.success('Đã cập nhật ảnh đại diện');
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <>
      <PageHeader title="Tài khoản" description="Thông tin cá nhân và mật khẩu đăng nhập." />
      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        <Panel>
          <div className="flex flex-col items-center text-center">
            <div className="relative">
              <Avatar name={user.fullName} url={user.avatarUrl} size={96} />
              <button
                onClick={() => fileRef.current?.click()}
                className="absolute bottom-0 right-0 grid size-9 place-items-center rounded-full border border-line bg-surface text-ink-soft hover:text-violet"
                aria-label="Đổi ảnh đại diện"
              >
                <Camera className="size-4" />
              </button>
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onAvatar} />
            </div>
            <div className="mt-3 font-semibold">{user.fullName}</div>
            <div className="text-sm text-ink-soft">{user.email}</div>
            <Badge tone="violet" className="mt-2">
              {ROLE[user.role]}
            </Badge>
            <div className="mt-3 text-sm text-muted">Tham gia từ {date(user.createdAt)}</div>
          </div>
        </Panel>
        <div className="flex flex-col gap-6">
          <Panel title="Thông tin cá nhân">
            <form onSubmit={infoForm.handleSubmit(saveInfo)} noValidate className="grid gap-4 sm:grid-cols-2">
              <Field label="Họ và tên" htmlFor="fn" error={ie.fullName?.message}>
                <Input id="fn" autoComplete="name" {...infoForm.register('fullName')} />
              </Field>
              <Field label="Số điện thoại" htmlFor="ph" error={ie.phone?.message}>
                <Input id="ph" type="tel" autoComplete="tel" {...infoForm.register('phone')} />
              </Field>
              <Field label="Email" hint="Email dùng để đăng nhập, không đổi được" className="sm:col-span-2">
                <Input value={user.email} disabled />
              </Field>
              <div className="sm:col-span-2">
                <Button type="submit" loading={infoForm.formState.isSubmitting} disabled={!infoForm.formState.isDirty}>
                  Lưu thông tin
                </Button>
              </div>
            </form>
          </Panel>
          <Panel title="Đổi mật khẩu">
            <form onSubmit={pwForm.handleSubmit(savePw)} noValidate className="grid items-start gap-4 sm:grid-cols-3">
              <Field label="Mật khẩu hiện tại" htmlFor="op" error={pe.oldPassword?.message}>
                <Input id="op" type="password" {...pwForm.register('oldPassword')} autoComplete="current-password" />
              </Field>
              <Field label="Mật khẩu mới" htmlFor="np" error={pe.newPassword?.message}>
                <Input id="np" type="password" {...pwForm.register('newPassword')} autoComplete="new-password" />
              </Field>
              <Field label="Nhập lại mật khẩu mới" htmlFor="cp" error={pe.confirm?.message}>
                <Input id="cp" type="password" {...pwForm.register('confirm')} autoComplete="new-password" />
              </Field>
              <div className="sm:col-span-3">
                <Button type="submit" variant="secondary" loading={pwForm.formState.isSubmitting}>
                  Đổi mật khẩu
                </Button>
              </div>
            </form>
          </Panel>
        </div>
      </div>
    </>
  );
}
