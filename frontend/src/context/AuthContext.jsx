// @ts-check
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authStore, http, setUnauthorizedHandler } from '../api/client';

/**
 * @typedef {'STUDENT' | 'TUTOR' | 'ADMIN'} Role
 * @typedef {{ id: number, email: string, fullName: string, role: Role, phone?: string | null, avatarUrl?: string | null, status?: string, createdAt?: string }} User
 * @typedef {{
 *   user: User | null,
 *   initializing: boolean,
 *   signIn: (result: { token: string, user: User }) => void,
 *   logout: () => void,
 *   refreshMe: () => Promise<User>,
 *   setUser: (u: User | null) => void,
 * }} AuthContextValue
 */

const AuthCtx = createContext(/** @type {AuthContextValue | null} */ (null));

/** Trạng thái đăng nhập toàn ứng dụng */
/** @param {{ children: import('react').ReactNode }} props */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(/** @returns {User | null} */ () => /** @type {any} */ (authStore.get()?.user) || null);
  const [initializing, setInitializing] = useState(true);

  const logout = useCallback(() => {
    authStore.clear();
    setUser(null);
  }, []);

  /** Lưu kết quả đăng nhập { token, user } */
  const signIn = useCallback(
    /** @param {{ token: string, user: User }} result */ (result) => {
      authStore.set(result);
      setUser(result.user);
    },
    [],
  );

  const refreshMe = useCallback(async () => {
    const me = await http.get('/me');
    const stored = authStore.get();
    if (stored) authStore.set({ ...stored, user: me });
    setUser(me);
    return me;
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(logout);
    if (authStore.token()) {
      refreshMe()
        .catch(() => logout())
        .finally(() => setInitializing(false));
    } else {
      setInitializing(false);
    }
  }, [logout, refreshMe]);

  return <AuthCtx.Provider value={{ user, initializing, signIn, logout, refreshMe, setUser }}>{children}</AuthCtx.Provider>;
}

/** @returns {AuthContextValue} */
export const useAuth = () => {
  const ctx = useContext(AuthCtx);
  if (!ctx) throw new Error('useAuth phải nằm trong AuthProvider');
  return ctx;
};
