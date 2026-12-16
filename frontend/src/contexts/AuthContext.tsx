'use client';

import {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  useRef,
  ReactNode,
} from 'react';
import { config } from '@/lib/config';
import { disconnectSocket, setSocketToken } from '@/lib/socket';

export interface AuthUser {
  id: string;
  first_name: string;
  last_name: string;
  username: string;
  email: string;
}

interface AuthContextType {
  user: AuthUser | null;
  token: string | null;
  pendingEmail: string | null;
  /** False until localStorage has been read: avoids SSR/client mismatch */
  mounted: boolean;
  login: (email: string, password: string) => Promise<{ error?: string; notConfirmed?: boolean }>;
  resendConfirmation: (email: string) => Promise<{ error?: string; message?: string }>;
  register: (fields: {
    first_name: string;
    last_name: string;
    username: string;
    email: string;
    password: string;
  }) => Promise<{ error?: string }>;
  forgotPassword: (email: string) => Promise<{ error?: string; message?: string }>;
  resetPassword: (token: string, password: string) => Promise<{ error?: string }>;
  logout: () => void;
  clearPending: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const STORAGE_KEY = 'cie10_auth';
// Cookie de sesión: la leen las navegaciones a /codes/* (el proxy no puede ver localStorage) para aplicar el límite de usuario logueado.
export const SESSION_COOKIE = 'cie10_session';
const SESSION_MAX_AGE_S = 3600;
const REFRESH_INTERVAL_MS = 10 * 60 * 1000;

function syncSessionCookie(token: string | null) {
  if (typeof document === 'undefined') return;
  const secure = window.location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = token
    ? `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; Max-Age=${SESSION_MAX_AGE_S}; SameSite=Lax${secure}`
    : `${SESSION_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax${secure}`;
}

function loadFromStorage(): { user: AuthUser; token: string } | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  // Lazy initializer: safe to read localStorage on client, returns null on SSR
  const [auth, setAuth] = useState<{ user: AuthUser; token: string } | null>(loadFromStorage);
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // También cubre sesiones anteriores a la cookie: al abrir la app se vuelve a escribir.
  useEffect(() => {
    syncSessionCookie(auth?.token ?? null);
  }, [auth?.token]);

  const authRef = useRef(auth);
  useEffect(() => {
    authRef.current = auth;
  }, [auth]);

  const persist = useCallback((data: { user: AuthUser; token: string } | null) => {
    authRef.current = data;
    setAuth(data);
    if (data) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      try {
        const res = await fetch(`${config.apiUrl}/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        });
        const data = await res.json();
        if (!res.ok)
          return {
            error: data.error ?? 'Error al iniciar sesión',
            notConfirmed: data.code === 'email_not_confirmed',
          };
        persist({ user: data.user, token: data.token });
        return {};
      } catch {
        return { error: 'No se pudo conectar con el servidor' };
      }
    },
    [persist]
  );

  const register = useCallback(
    async ({
      first_name,
      last_name,
      username,
      email,
      password,
    }: {
      first_name: string;
      last_name: string;
      username: string;
      email: string;
      password: string;
    }) => {
      try {
        const res = await fetch(`${config.apiUrl}/auth/register`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ first_name, last_name, username, email, password }),
        });
        const data = await res.json();

        if (!res.ok) {
          const firstError = data.errors
            ? Object.values(data.errors as Record<string, string[]>).flat()[0]
            : 'Error al registrarse';
          return { error: firstError as string };
        }

        if (data.status === 'pending_confirmation') {
          setPendingEmail(email);
          return {};
        }

        persist({ user: data.user, token: data.token });
        return {};
      } catch {
        return { error: 'No se pudo conectar con el servidor' };
      }
    },
    [persist]
  );

  const resendConfirmation = useCallback(async (email: string) => {
    try {
      const res = await fetch(`${config.apiUrl}/auth/resend-confirmation`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) return { error: data.error ?? 'Error' };
      return { message: data.message as string };
    } catch {
      return { error: 'No se pudo conectar con el servidor' };
    }
  }, []);

  const forgotPassword = useCallback(async (email: string) => {
    try {
      const res = await fetch(`${config.apiUrl}/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) return { error: data.error ?? 'Error' };
      return { message: data.message as string };
    } catch {
      return { error: 'No se pudo conectar con el servidor' };
    }
  }, []);

  // Como /auth/confirm: el reset valido ya devuelve sesion (y activa la cuenta si seguia pendiente)
  const resetPassword = useCallback(
    async (token: string, password: string) => {
      try {
        const res = await fetch(`${config.apiUrl}/auth/reset-password`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token, password }),
        });
        const data = await res.json();
        if (!res.ok) {
          const firstError = data.errors
            ? (Object.values(data.errors as Record<string, string[]>).flat()[0] as string)
            : data.error;
          return { error: firstError ?? 'Error' };
        }
        persist({ user: data.user, token: data.token });
        return {};
      } catch {
        return { error: 'No se pudo conectar con el servidor' };
      }
    },
    [persist]
  );

  const clearPending = useCallback(() => setPendingEmail(null), []);

  const logout = useCallback(() => {
    disconnectSocket();
    persist(null);
    setPendingEmail(null);
  }, [persist]);

  const renewSession = useCallback(async () => {
    const current = authRef.current;
    if (!current) return;
    try {
      const res = await fetch(`${config.apiUrl}/auth/refresh`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${current.token}` },
      });
      if (res.status === 401) {
        logout();
        return;
      }
      if (!res.ok) return;
      const data = await res.json();
      if (authRef.current?.token !== current.token) return;
      setSocketToken(data.token);
      persist({ user: current.user, token: data.token });
    } catch {
      return;
    }
  }, [logout, persist]);

  const hasSession = auth !== null;
  useEffect(() => {
    if (!hasSession) return;
    renewSession();
    const timer = setInterval(renewSession, REFRESH_INTERVAL_MS);
    const onVisible = () => {
      if (document.visibilityState === 'visible') renewSession();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [hasSession, renewSession]);

  return (
    <AuthContext.Provider
      value={{
        user: auth?.user ?? null,
        token: auth?.token ?? null,
        pendingEmail,
        mounted,
        login,
        register,
        forgotPassword,
        resendConfirmation,
        resetPassword,
        logout,
        clearPending,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
