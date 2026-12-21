'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import Cookies from 'js-cookie';
import api, { AUTH_COOKIE } from '@/lib/api';
import type { User, LoginRequest, LoginResponse } from '@/types';

/* ═══════════════════════════════════════════════════════════
   Auth Provider — Single source of truth for authentication
   ═══════════════════════════════════════════════════════════
   Cookie lifecycle:
     SET    → only in login()
     REMOVE → only in logout() or when /auth/profile returns 401

   The axios interceptor does NOT touch the cookie.
   This prevents the redirect loop caused by API calls
   (contacts, stats, etc.) removing the cookie on failure.
   ═══════════════════════════════════════════════════════════ */

const USER_STORAGE_KEY = 'rist_user';

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (credentials: LoginRequest) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// ─── LocalStorage helpers (for instant session restore) ───
function persistUser(user: User | null) {
  try {
    if (user) {
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(USER_STORAGE_KEY);
    }
  } catch {
    // localStorage not available (SSR, private mode, etc.)
  }
}

function getPersistedUser(): User | null {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

// ─── Verify token with backend ────────────────────────────
// Backend endpoint is /auth/me (confirmed in auth.controller.ts).
// We try /auth/me first and fall back to /auth/profile if 404.
async function verifyToken(): Promise<User> {
  try {
    const res = await api.get<User>('/auth/me');
    return res.data;
  } catch (err: unknown) {
    const axiosErr = err as { response?: { status?: number } };
    if (axiosErr?.response?.status === 404) {
      const res = await api.get<User>('/auth/profile');
      return res.data;
    }
    throw err;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // ─── Restore session on mount ───────────────────────────
  useEffect(() => {
    const token = Cookies.get(AUTH_COOKIE);

    if (!token) {
      // No token → definitely not authenticated
      setUser(null);
      persistUser(null);
      setIsLoading(false);
      return;
    }

    // Restore from localStorage instantly (avoids flash of spinner)
    const cached = getPersistedUser();
    if (cached) {
      setUser(cached);
    }

    // Verify with backend in the background
    verifyToken()
      .then((freshUser) => {
        setUser(freshUser);
        persistUser(freshUser);
      })
      .catch((err: unknown) => {
        const axiosErr = err as { response?: { status?: number } };

        if (axiosErr?.response?.status === 401) {
          // Token is explicitly invalid → clear everything
          Cookies.remove(AUTH_COOKIE);
          setUser(null);
          persistUser(null);
        }
        // For ANY other error (404, 500, network timeout, etc.):
        // Keep the cookie AND the cached user. The token might
        // still be valid — the backend could just be temporarily
        // unreachable or the endpoint might not exist.
        // Individual page API calls will show their own errors.
      })
      .finally(() => setIsLoading(false));
  }, []);

  // ─── Login ──────────────────────────────────────────────
  const login = useCallback(async (credentials: LoginRequest) => {
    const { data } = await api.post<LoginResponse>(
      '/auth/login',
      credentials,
    );
    Cookies.set(AUTH_COOKIE, data.token, {
      expires: 7,
      sameSite: 'lax',
    });
    setUser(data.user);
    persistUser(data.user);
  }, []);

  // ─── Logout ─────────────────────────────────────────────
  const logout = useCallback(() => {
    Cookies.remove(AUTH_COOKIE);
    setUser(null);
    persistUser(null);
    window.location.href = '/login';
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: !!user,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
