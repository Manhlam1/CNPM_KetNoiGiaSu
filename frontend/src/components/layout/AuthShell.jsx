import { useTranslation } from 'react-i18next';
import { Logo } from '../Logo';
import { LanguageSwitcher } from '../LanguageSwitcher';

/** Khung trang đăng nhập/đăng ký: bên trái là trang vở ô ly với lời nhắn viết tay */
export function AuthShell({ title, subtitle, children, note }) {
  const { t } = useTranslation();
  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_minmax(420px,520px)]">
      <aside className="oly-paper relative hidden flex-col justify-between border-r border-line p-10 pl-20 lg:flex">
        <Logo />
        <div className="max-w-md">
          <p className="font-[family-name:var(--font-hand)] text-[34px] leading-[1.25] text-ink">{note || t('authShell.note')}</p>
          <p className="mt-6 text-ink-soft">{t('authShell.body')}</p>
        </div>
        <p className="text-sm text-muted">{t('authShell.project')}</p>
      </aside>
      <main className="relative flex flex-col justify-center px-5 py-10 sm:px-12">
        <LanguageSwitcher className="absolute right-4 top-4" />
        <div className="mb-8 lg:hidden">
          <Logo />
        </div>
        <h1 className="text-[28px] font-bold">{title}</h1>
        {subtitle && <p className="mt-1.5 text-ink-soft">{subtitle}</p>}
        <div className="mt-7">{children}</div>
      </main>
    </div>
  );
}
