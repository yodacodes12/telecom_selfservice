import type { Role } from '../config/permissions';

export interface AuthUser {
  id: string;
  email: string;
  role: Role;
  customerId?: string | null;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export {};
