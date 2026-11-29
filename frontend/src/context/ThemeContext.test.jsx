import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { THEME_KEY, ThemeProvider, useTheme } from './ThemeContext';

function Probe() {
  const { theme, choice, toggle, setChoice } = useTheme();
  return (
    <>
      <span data-testid="t">{`${choice}:${theme}`}</span>
      <button onClick={toggle}>toggle</button>
      <button onClick={() => setChoice('system')}>system</button>
    </>
  );
}

describe('ThemeContext', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove('dark');
  });

  it('mặc định theo hệ thống (sáng) và bật/tắt lớp .dark trên <html>', async () => {
    render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>,
    );
    expect(screen.getByTestId('t')).toHaveTextContent('system:light');
    await userEvent.click(screen.getByText('toggle'));
    expect(screen.getByTestId('t')).toHaveTextContent('dark:dark');
    expect(document.documentElement).toHaveClass('dark');
    expect(localStorage.getItem(THEME_KEY)).toBe('dark');
    await act(() => userEvent.click(screen.getByText('system')));
    expect(localStorage.getItem(THEME_KEY)).toBeNull();
    expect(document.documentElement).not.toHaveClass('dark');
  });

  it('đọc lựa chọn đã lưu', () => {
    localStorage.setItem(THEME_KEY, 'dark');
    render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>,
    );
    expect(screen.getByTestId('t')).toHaveTextContent('dark:dark');
  });
});
