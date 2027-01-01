import { createContext } from 'react';
import type { LoginResponse, SessionUser } from '../types/auth';

export interface AuthContextValue {
  user: SessionUser | null;
  /** True while the stored token is being validated on first load. */
  initializing: boolean;
  login: (email: string, password: string) => Promise<SessionUser>;
  acceptSession: (result: LoginResponse) => void;
  refresh: () => Promise<void>;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
