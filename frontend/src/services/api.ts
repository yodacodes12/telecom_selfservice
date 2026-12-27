import axios, { AxiosError } from 'axios';
import type { ApiErrorBody } from '../types/api';
import { SAMPLE_HEADER, sampleMode } from './sampleMode';
import { tokenStorage } from './tokenStorage';

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:4000/api/v1';

export const api = axios.create({ baseURL: API_BASE_URL, timeout: 15_000 });

api.interceptors.request.use((config) => {
  const token = tokenStorage.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  if (sampleMode.isEnabled()) config.headers[SAMPLE_HEADER] = '1';
  return config;
});

type UnauthorizedListener = () => void;
let onUnauthorized: UnauthorizedListener | null = null;
/** AuthContext registers here so an expired token logs the user out everywhere. */
export const setUnauthorizedHandler = (fn: UnauthorizedListener | null) => {
  onUnauthorized = fn;
};

api.interceptors.response.use(
  (res) => res,
  (error: AxiosError<ApiErrorBody>) => {
    if (error.response?.status === 401 && tokenStorage.get()) onUnauthorized?.();
    return Promise.reject(error);
  },
);

/** Extracts a human-readable message from any API / network error. */
export function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError<ApiErrorBody>(error)) {
    if (error.response?.data?.error?.message) return error.response.data.error.message;
    if (error.code === 'ECONNABORTED') return 'The server took too long to respond.';
    if (!error.response) return 'Unable to reach the server. Check that the API is running.';
  }
  return error instanceof Error ? error.message : 'Something went wrong.';
}
