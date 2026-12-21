import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import Cookies from 'js-cookie';

const AUTH_COOKIE = process.env.NEXT_PUBLIC_AUTH_COOKIE || 'rist_token';

/**
 * Axios instance preconfigurada para el backend RIST.
 *
 * En el navegador usa rutas relativas (/api/*) que Next.js reescribe
 * al backend via rewrites en next.config.mjs.
 * En el servidor (SSR) usa la URL absoluta directa al backend.
 */
const api = axios.create({
  baseURL:
    typeof window !== 'undefined'
      ? '/api' // Client-side: goes through Next.js rewrite proxy
      : `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3051'}/api`,
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
});

// ─── Request interceptor: attach JWT ──────────────────────
api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = Cookies.get(AUTH_COOKIE);
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// ─── Response interceptor ─────────────────────────────────
// IMPORTANT: Do NOT remove cookies here. Cookie lifecycle is managed
// exclusively by AuthProvider (login/logout/verify). Removing the
// cookie on any 401 caused a redirect loop when navigating between modules.
api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => Promise.reject(error),
);

export default api;
export { AUTH_COOKIE };
