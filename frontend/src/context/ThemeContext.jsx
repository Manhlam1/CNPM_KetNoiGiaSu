import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

/** Khóa localStorage lưu lựa chọn giao diện; index.html đọc cùng khóa này để tránh nháy sáng khi tải trang */
export const THEME_KEY = 'tutorhub-theme';

const ThemeContext = createContext(null);
const media = () => window.matchMedia('(prefers-color-scheme: dark)');

function readChoice() {
  try {
    const v = localStorage.getItem(THEME_KEY);
    return v === 'light' || v === 'dark' ? v : 'system';
  } catch {
    return 'system';
  }
}

/**
 * Giao diện sáng / tối / theo hệ thống.
 * `choice` là lựa chọn của người dùng, `theme` là giao diện đang hiển thị thực tế.
 */
export function ThemeProvider({ children }) {
  const [choice, setChoiceState] = useState(readChoice);
  const [systemDark, setSystemDark] = useState(() => media().matches);
  const theme = choice === 'system' ? (systemDark ? 'dark' : 'light') : choice;

  useEffect(() => {
    const m = media();
    const on = (e) => setSystemDark(e.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#0e131d' : '#fcfdff');
  }, [theme]);

  const setChoice = useCallback((v) => {
    setChoiceState(v);
    try {
      if (v === 'system') localStorage.removeItem(THEME_KEY);
      else localStorage.setItem(THEME_KEY, v);
    } catch {
      /* chế độ riêng tư: vẫn đổi được trong phiên hiện tại */
    }
  }, []);

  const value = useMemo(
    () => ({ choice, theme, setChoice, toggle: () => setChoice(theme === 'dark' ? 'light' : 'dark') }),
    [choice, theme, setChoice],
  );
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme phải nằm trong ThemeProvider');
  return ctx;
}
