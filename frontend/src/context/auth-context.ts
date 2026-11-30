import { createContext } from 'react';
import type { SessionUser } from '../types/auth';

export interface AuthContextValue {
  user: SessionUser | null;
  /** True while the stored token is being validated on first load. */
  initializing: boolean;
  login: (email: string, password: string) => Promise<SessionUser>;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
