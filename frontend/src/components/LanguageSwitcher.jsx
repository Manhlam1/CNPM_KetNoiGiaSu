import { Languages } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from './ui';

/** Nút đổi Tiếng Việt / English. Lựa chọn được nhớ trong localStorage. */
export function LanguageSwitcher({ className }) {
  const { t, i18n } = useTranslation();
  const next = i18n.resolvedLanguage === 'en' ? 'vi' : 'en';
  return (
    <Button variant="ghost" size="sm" className={className} onClick={() => i18n.changeLanguage(next)} tooltip={t('common.switchLanguage')}>
      <Languages className="size-4" aria-hidden />
      <span className="text-sm font-semibold">{i18n.resolvedLanguage === 'en' ? 'EN' : 'VI'}</span>
      <span className="sr-only">{t('common.switchLanguage')}</span>
    </Button>
  );
}
