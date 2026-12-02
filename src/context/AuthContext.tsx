import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

export interface AuthUser {
  sub: string;
  email: string;
  name: string;
  givenName?: string;
  picture?: string;
  signedInAt: number;
  expiresAt: number;
}

interface GoogleJwtPayload {
  sub?: string;
  email?: string;
  email_verified?: boolean | string;
  name?: string;
  given_name?: string;
  picture?: string;
  aud?: string;
  iss?: string;
  exp?: number;
}

interface AuthContextValue {
  user: AuthUser | null;
  googleClientId: string;
  isConfigured: boolean;
  isVerifying: boolean;
  authError: string | null;
  clearAuthError: () => void;
  signInWithGoogleCredential: (credential: string) => Promise<void>;
  signOut: () => void;
}

const SESSION_STORAGE_KEY = 'qawaid_google_session_v1';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const VALID_ISSUERS = new Set(['accounts.google.com', 'https://accounts.google.com']);

function getConfiguredClientId(): string {
  const raw = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();
  if (!raw || raw.startsWith('your-google-oauth-client-id')) return '';
  return raw;
}

function decodeJwtPayload(token: string): GoogleJwtPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const binary = window.atob(padded);
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    const json = new TextDecoder().decode(bytes);
    return JSON.parse(json) as GoogleJwtPayload;
  } catch {
    return null;
  }
}

function loadStoredSession(): AuthUser | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AuthUser>;
    if (
      !parsed ||
      typeof parsed.sub !== 'string' ||
      typeof parsed.email !== 'string' ||
      typeof parsed.name !== 'string'
    ) {
      return null;
    }
    if (typeof parsed.expiresAt === 'number' && parsed.expiresAt <= Date.now()) {
      window.localStorage.removeItem(SESSION_STORAGE_KEY);
      return null;
    }
    return {
      sub: parsed.sub,
      email: parsed.email,
      name: parsed.name,
      givenName: typeof parsed.givenName === 'string' ? parsed.givenName : undefined,
      picture: typeof parsed.picture === 'string' ? parsed.picture : undefined,
      signedInAt: typeof parsed.signedInAt === 'number' ? parsed.signedInAt : Date.now(),
      expiresAt: typeof parsed.expiresAt === 'number' ? parsed.expiresAt : Date.now() + SESSION_TTL_MS,
    };
  } catch {
    return null;
  }
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const googleClientId = useMemo(getConfiguredClientId, []);
  const [user, setUser] = useState<AuthUser | null>(loadStoredSession);
  const [isVerifying, setIsVerifying] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const persistUser = useCallback((nextUser: AuthUser) => {
    setUser(nextUser);
    try {
      window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(nextUser));
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const signInWithGoogleCredential = useCallback(
    async (credential: string) => {
      if (!credential) {
        setAuthError('Google did not return a sign-in credential. Please try again.');
        return;
      }

      setIsVerifying(true);
      setAuthError(null);

      try {
        // Primary path: verify Google ID token server-side via Vercel function / Vite middleware
        const res = await fetch('/api/auth/google', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ credential }),
        });

        const contentType = res.headers.get('content-type') || '';
        if (contentType.includes('application/json')) {
          const data = (await res.json()) as {
            user?: {
              sub: string;
              email: string;
              name: string;
              givenName?: string;
              picture?: string;
            };
            error?: string;
          };

          if (!res.ok || !data.user) {
            throw new Error(data.error || 'Google sign-in verification failed.');
          }

          persistUser({
            sub: data.user.sub,
            email: data.user.email,
            name: data.user.name,
            givenName: data.user.givenName,
            picture: data.user.picture,
            signedInAt: Date.now(),
            expiresAt: Date.now() + SESSION_TTL_MS,
          });
          return;
        }

        // Static-host fallback: validate GIS JWT payload directly if /api route is unavailable
        const payload = decodeJwtPayload(credential);
        const emailVerified =
          payload?.email_verified === true || payload?.email_verified === 'true';

        if (
          !payload?.sub ||
          !payload.email ||
          !emailVerified ||
          !payload.iss ||
          !VALID_ISSUERS.has(payload.iss) ||
          (googleClientId && payload.aud !== googleClientId) ||
          (typeof payload.exp === 'number' && payload.exp * 1000 <= Date.now())
        ) {
          throw new Error('Could not validate your Google account credential. Please try again.');
        }

        persistUser({
          sub: payload.sub,
          email: payload.email,
          name: payload.name || payload.email.split('@')[0],
          givenName: payload.given_name,
          picture: payload.picture,
          signedInAt: Date.now(),
          expiresAt: Date.now() + SESSION_TTL_MS,
        });
      } catch (err) {
        setAuthError(
          err instanceof Error ? err.message : 'Unable to complete Google sign-in right now.'
        );
      } finally {
        setIsVerifying(false);
      }
    },
    [googleClientId, persistUser]
  );

  const signOut = useCallback(() => {
    try {
      const gis = (window as unknown as {
        google?: { accounts?: { id?: { disableAutoSelect?: () => void } } };
      }).google;
      gis?.accounts?.id?.disableAutoSelect?.();
    } catch {
      // Ignore GIS cleanup errors
    }
    try {
      window.localStorage.removeItem(SESSION_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    setUser(null);
    setAuthError(null);
  }, []);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      googleClientId,
      isConfigured: Boolean(googleClientId),
      isVerifying,
      authError,
      clearAuthError,
      signInWithGoogleCredential,
      signOut,
    }),
    [
      user,
      googleClientId,
      isVerifying,
      authError,
      clearAuthError,
      signInWithGoogleCredential,
      signOut,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
