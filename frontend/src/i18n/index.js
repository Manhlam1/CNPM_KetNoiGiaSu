// @ts-check
// ============================================================
//  Đa ngôn ngữ (react-i18next). Tiếng Việt là mặc định và là ngôn ngữ dự phòng.
//  Đã dịch: khung trang (menu, thanh trên, chân trang), trang chủ, đăng nhập,
//  đăng ký, quên mật khẩu và thông báo lỗi form. Các trang bên trong ứng dụng
//  vẫn tiếng Việt; dịch thêm bằng cách thêm khóa vào locales/*.json rồi dùng t('...').
// ============================================================
import i18n from 'i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import { initReactI18next } from 'react-i18next';
import en from './locales/en.json';
import vi from './locales/vi.json';

export const LANG_KEY = 'tutorhub-lang';
export const LANGUAGES = ['vi', 'en'];

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: { vi: { translation: vi }, en: { translation: en } },
    fallbackLng: 'vi',
    supportedLngs: LANGUAGES,
    nonExplicitSupportedLngs: true, // en-US -> en
    interpolation: { escapeValue: false }, // React đã tự escape
    detection: { order: ['localStorage', 'navigator'], lookupLocalStorage: LANG_KEY, caches: ['localStorage'] },
    returnNull: false,
  });

/** @param {string | undefined} lng */
const syncHtmlLang = (lng) => document.documentElement.setAttribute('lang', (lng || 'vi').slice(0, 2));
syncHtmlLang(i18n.resolvedLanguage);
i18n.on('languageChanged', syncHtmlLang);

export default i18n;
