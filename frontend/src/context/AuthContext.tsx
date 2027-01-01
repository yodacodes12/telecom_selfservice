import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { setUnauthorizedHandler } from '../services/api';
import { authService } from '../services/authService';
import { tokenStorage } from '../services/tokenStorage';
import type { LoginResponse, SessionUser } from '../types/auth';
import { AuthContext, type AuthContextValue } from './auth-context';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [initializing, setInitializing] = useState(() => Boolean(tokenStorage.get()));

  const logout = useCallback(() => {
    tokenStorage.clear();
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(logout);
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  // Restore an existing session on page load.
  useEffect(() => {
    if (!tokenStorage.get()) return;
    authService
      .me()
      .then(setUser)
      .catch(() => tokenStorage.clear())
      .finally(() => setInitializing(false));
  }, []);

  const refresh = useCallback(async () => setUser(await authService.me()), []);
  const acceptSession = useCallback((result: LoginResponse) => {
    tokenStorage.set(result.token);
    setUser(result.user);
  }, []);
  const login = useCallback(
    async (email: string, password: string) => {
      const result = await authService.login(email, password);
      acceptSession(result);
      return result.user;
    },
    [acceptSession],
  );

  const value = useMemo<AuthContextValue>(
    () => ({ user, initializing, login, logout, acceptSession, refresh }),
    [user, initializing, login, logout, acceptSession, refresh],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
