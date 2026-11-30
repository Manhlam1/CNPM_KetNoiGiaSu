import { Suspense, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { ChevronDown, LogOut, Menu, Moon, Sun, UserRound, Wallet, CreditCard, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useRealtime } from '../../context/RealtimeContext';
import { Logo } from '../Logo';
import { Avatar, PageLoader, cx } from '../ui';
import { NAV } from './navigation';
import { NotificationBell } from '../NotificationBell';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu';
import { useTheme } from '../../context/ThemeContext';
import { useTranslation } from 'react-i18next';
import { LanguageSwitcher } from '../LanguageSwitcher';

/** Khung sau đăng nhập: thanh bên theo vai trò + nội dung */
export function AppLayout() {
  const { user, logout } = useAuth();
  const theme = useTheme();
  const { t } = useTranslation();
  const { counts } = useRealtime();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const items = NAV[user?.role] || [];

  const doLogout = () => {
    logout();
    navigate('/login');
  };

  const sidebar = (
    <nav className="flex flex-col gap-0.5 p-3" aria-label={t('common.mainMenu')}>
      {items.map((it) => {
        const Icon = it.icon;
        const n = it.badge ? counts[it.badge] : 0;
        return (
          <NavLink
            key={it.to}
            to={it.to}
            end={it.end}
            onClick={() => setOpen(false)}
            className={({ isActive }) =>
              cx(
                'flex items-center gap-3 rounded-[var(--radius-sm)] px-3 py-2 text-[15px] transition-colors',
                isActive ? 'bg-violet-tint font-semibold text-violet' : 'text-ink-soft hover:bg-wash hover:text-ink',
              )
            }
          >
            <Icon className="size-[18px] shrink-0" aria-hidden />
            <span className="flex-1">{t(it.label)}</span>
            {n > 0 && <span className="tabular rounded-full bg-redpen px-1.5 text-xs font-semibold text-on-accent">{n > 99 ? '99+' : n}</span>}
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-wash/60">
      <header className="sticky top-0 z-40 flex h-14 items-center gap-3 border-b border-line bg-surface px-4">
        <button className="rounded p-1.5 text-ink-soft hover:bg-wash lg:hidden" onClick={() => setOpen(true)} aria-label={t('common.openMenu')}>
          <Menu className="size-5" />
        </button>
        <Logo to="/" />
        <div className="ml-auto flex items-center gap-2">
          <LanguageSwitcher className="max-sm:hidden" />
          <NotificationBell />
          {/* Menu tài khoản: bấm avatar để mở */}
          <DropdownMenu>
            <DropdownMenuTrigger className="flex items-center gap-2 rounded-[var(--radius-sm)] px-1.5 py-1 text-left hover:bg-wash data-[state=open]:bg-wash">
              <Avatar name={user?.fullName} url={user?.avatarUrl} size={32} />
              <div className="hidden leading-tight sm:block">
                <div className="text-sm font-medium">{user?.fullName}</div>
                <div className="text-xs text-muted">{t(`role.${user?.role}`)}</div>
              </div>
              <ChevronDown className="hidden size-4 text-muted sm:block" aria-hidden />
              <span className="sr-only">{t('common.accountMenu')}</span>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel className="font-normal">
                <div className="truncate text-sm font-medium">{user?.fullName}</div>
                <div className="truncate text-xs text-muted">{user?.email}</div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link to="/app/profile">
                  <UserRound /> {t('common.profile')}
                </Link>
              </DropdownMenuItem>
              {(user?.role === 'TUTOR' || user?.role === 'STUDENT') && (
                <DropdownMenuItem asChild>
                  <Link to="/app/wallet">
                    <Wallet /> {t('common.myWallet')}
                  </Link>
                </DropdownMenuItem>
              )}
              {user?.role === 'STUDENT' && (
                <DropdownMenuItem asChild>
                  <Link to="/app/payments">
                    <CreditCard /> {t('common.paymentHistory')}
                  </Link>
                </DropdownMenuItem>
              )}
              <DropdownMenuItem onSelect={(e) => (e.preventDefault(), theme.toggle())}>
                {theme.theme === 'dark' ? <Sun /> : <Moon />} {theme.theme === 'dark' ? t('common.themeLightShort') : t('common.themeDarkShort')}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onSelect={doLogout}>
                <LogOut /> {t('common.logout')}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>
      <div className="flex">
        <aside className="sticky top-14 hidden h-[calc(100vh-3.5rem)] w-64 shrink-0 overflow-y-auto border-r border-line bg-surface lg:block">
          {sidebar}
        </aside>
        {open && (
          <div className="fixed inset-0 z-50 bg-ink/40 lg:hidden" onClick={() => setOpen(false)}>
            <aside className="h-full w-72 overflow-y-auto bg-surface" onClick={(e) => e.stopPropagation()}>
              <div className="flex h-14 items-center justify-between border-b border-line px-4">
                <Logo to="/" />
                <button onClick={() => setOpen(false)} aria-label={t('common.closeMenu')} className="rounded p-1.5 hover:bg-wash">
                  <X className="size-5" />
                </button>
              </div>
              {sidebar}
            </aside>
          </div>
        )}
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-8 sm:py-8">
          <div className="mx-auto max-w-6xl">
            {/* Giữ khung trang khi trang con đang tải lười */}
            <Suspense fallback={<PageLoader />}>
              <Outlet />
            </Suspense>
          </div>
        </main>
      </div>
    </div>
  );
}
