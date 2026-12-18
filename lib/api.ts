import Constants from 'expo-constants';
import axios, { AxiosError } from 'axios';
import { getToken } from './auth';

// Base URL for the backend API.
// Read from app.json extra.apiUrl so it works on emulator/device/web without code changes.
//   - app.json extra.apiUrl is "http://192.168.1.8:3000/api" (PC's LAN IP, for physical devices)
//   - Android emulator: set extra.apiUrl to "http://10.0.2.2:3000/api"
//   - Fallback for local/web: http://localhost:3000/api
const expoExtra = (Constants.expoConfig?.extra as { apiUrl?: string } | undefined) ?? {};
export const API_BASE = expoExtra.apiUrl ?? 'http://localhost:3000/api';

export const api = axios.create({ baseURL: API_BASE });

// Server root without /api — uploaded photos are served from /uploads
export const API_ORIGIN = API_BASE.replace(/\/api\/?$/, '');
export const assetUrl = (path: string) => (/^https?:\/\//.test(path) ? path : `${API_ORIGIN}${path}`);

// Set by lib/session (avoids a circular import): signs out and returns to the login screen
let onUnauthorized: (() => void) | null = null;
export function setUnauthorizedHandler(handler: () => void) {
  onUnauthorized = handler;
}

// Screens can mount (and request) before the root layout has loaded the stored token,
// so fall back to SecureStore when it isn't in memory yet.
api.interceptors.request.use(async (config) => {
  let token = (globalThis as any).__mobileToken;
  if (!token) {
    token = await getToken();
    if (token) (globalThis as any).__mobileToken = token;
  }
  if (token) config.headers['x-auth-token'] = token;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err: AxiosError) => {
    // Expired/invalid token on an authenticated request → sign out
    if (err.response?.status === 401 && err.config?.headers?.['x-auth-token']) {
      onUnauthorized?.();
    }
    return Promise.reject(err);
  }
);

export type ApiError = { code?: string; message?: string };

export function extractErrorMessage(err: unknown, fallback: string): string {
  const axiosErr = err as AxiosError<{ error?: ApiError }>;
  return (
    axiosErr.response?.data?.error?.message ||
    axiosErr.response?.data?.error?.code ||
    fallback
  );
}
