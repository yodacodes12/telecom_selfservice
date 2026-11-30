import type { ApiSuccess } from '../types/api';
import type { LoginResponse, SessionUser } from '../types/auth';
import { api } from './api';

export const authService = {
  async login(email: string, password: string) {
    const { data } = await api.post<ApiSuccess<LoginResponse>>('/auth/login', { email, password });
    return data.data;
  },
  async me() {
    const { data } = await api.get<ApiSuccess<SessionUser>>('/auth/me');
    return data.data;
  },
};
