import Constants from 'expo-constants';
import axios, { AxiosError } from 'axios';
import { getToken } from './auth';

// Base URL for the backend API.
//   - Development (Expo Go): the backend runs on the same PC as the dev server, so use the
//     dev server's host — this follows the PC's LAN IP, and over USB (`adb reverse` for
//     ports 8081 and 3000) it is 127.0.0.1.
//   - Release builds: app.json extra.apiUrl.
//   - Fallback for local/web: http://localhost:3000/api
const expoExtra = (Constants.expoConfig?.extra as { apiUrl?: string } | undefined) ?? {};
const devHost = __DEV__ ? Constants.expoConfig?.hostUri?.split(':')[0] : undefined;
export const API_BASE = devHost
  ? `http://${devHost}:3000/api`
  : (expoExtra.apiUrl ?? 'http://localhost:3000/api');

// A VS Code / Microsoft dev tunnel shows browsers a "you're about to connect" page first;
// this header lets the app's requests straight through.
export const api = axios.create({
  baseURL: API_BASE,
  headers: /\.devtunnels\.ms/.test(API_BASE) ? { 'X-Tunnel-Skip-AntiPhishing-Page': 'true' } : undefined,
});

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
