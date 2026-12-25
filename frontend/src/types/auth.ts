export type Role = 'CUSTOMER' | 'AGENT' | 'PRODUCT_ADMIN' | 'SUPERVISOR' | 'ADMINISTRATOR';

export interface SessionUser {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  permissions: string[];
  customerId: string | null;
}

export interface LoginResponse {
  token: string;
  tokenType: 'Bearer';
  expiresIn: string;
  user: SessionUser;
}
