import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Compass,
  Loader2,
  ShieldCheck,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';

interface GoogleAccountsIdApi {
  initialize: (config: {
    client_id: string;
    callback: (response: { credential?: string }) => void;
    auto_select?: boolean;
    cancel_on_tap_outside?: boolean;
    ux_mode?: 'popup' | 'redirect';
  }) => void;
  renderButton: (
    parent: HTMLElement,
    options: {
      theme?: 'outline' | 'filled_blue' | 'filled_black';
      size?: 'large' | 'medium' | 'small';
      text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin';
      shape?: 'rectangular' | 'pill' | 'circle' | 'square';
      logo_alignment?: 'left' | 'center';
      width?: number;
    }
  ) => void;
  prompt: () => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: GoogleAccountsIdApi;
      };
    };
  }
}

function loadGisScript(): Promise<GoogleAccountsIdApi> {
  if (window.google?.accounts?.id) {
    return Promise.resolve(window.google.accounts.id);
  }

  return new Promise((resolve, reject) => {
    const start = Date.now();
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src^="https://accounts.google.com/gsi/client"]'
    );

    const poll = () => {
      if (window.google?.accounts?.id) {
        resolve(window.google.accounts.id);
        return;
      }
      if (Date.now() - start > 10000) {
        reject(new Error('Google Sign-In failed to load. Check your internet connection or ad blocker.'));
        return;
      }
      window.setTimeout(poll, 100);
    };

    if (!existing) {
      const script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      script.onerror = () =>
        reject(new Error('Unable to load Google Sign-In script. Check your connection.'));
      document.head.appendChild(script);
    }

    poll();
  });
}

export function LoginView() {
  const {
    googleClientId,
    isConfigured,
    isVerifying,
    authError,
    clearAuthError,
    signInWithGoogleCredential,
  } = useAuth();

  const buttonHostRef = useRef<HTMLDivElement | null>(null);
  const [scriptLoading, setScriptLoading] = useState(isConfigured);
  const [scriptError, setScriptError] = useState<string | null>(null);

  useEffect(() => {
    if (!isConfigured) {
      setScriptLoading(false);
      return;
    }

    let cancelled = false;
    setScriptLoading(true);
    setScriptError(null);

    loadGisScript()
      .then((gisId) => {
        if (cancelled) return;

        gisId.initialize({
          client_id: googleClientId,
          callback: (response) => {
            if (response.credential) {
              void signInWithGoogleCredential(response.credential);
            }
          },
          auto_select: false,
          cancel_on_tap_outside: true,
          ux_mode: 'popup',
        });

        const host = buttonHostRef.current;
        if (host) {
          host.innerHTML = '';
          const targetWidth = Math.min(340, Math.max(240, host.clientWidth || 320));
          gisId.renderButton(host, {
            theme: 'outline',
            size: 'large',
            text: 'continue_with',
            shape: 'pill',
            logo_alignment: 'center',
            width: targetWidth,
          });
        }

        setScriptLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setScriptLoading(false);
        setScriptError(
          err instanceof Error ? err.message : 'Unable to initialize Google Sign-In.'
        );
      });

    return () => {
      cancelled = true;
    };
  }, [googleClientId, isConfigured, signInWithGoogleCredential]);

  const combinedError = authError || scriptError;

  return (
    <div className="relative flex min-h-[100dvh] flex-col items-center justify-center overflow-hidden bg-[#eef2f7] px-4 py-10 text-slate-900">
      {/* Luminous Liquid Glass Aurora Mesh Background */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        <div
          className="absolute -top-36 -left-28 h-[560px] w-[560px] rounded-full blur-[125px] opacity-[0.36]"
          style={{ backgroundColor: '#10b981' }}
        />
        <div
          className="absolute top-1/3 -right-28 h-[520px] w-[520px] rounded-full blur-[135px] opacity-[0.26]"
          style={{ backgroundColor: '#0ea5e9' }}
        />
        <div
          className="absolute -bottom-36 left-1/4 h-[500px] w-[500px] rounded-full blur-[140px] opacity-[0.22]"
          style={{ backgroundColor: '#6366f1' }}
        />
      </div>

      <div className="relative z-10 w-full max-w-md space-y-5">
        {/* Main Frosted Glass Login Card */}
        <div className="glass-panel rounded-3xl p-6 sm:p-8 ring-1 ring-slate-900/[0.08] space-y-6">
          {/* Brand Header */}
          <div className="text-center space-y-3">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-600/25">
              <Sparkles className="h-7 w-7" />
            </div>

            <div className="space-y-1">
              <div className="flex items-baseline justify-center gap-2.5">
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
                  Qawa&apos;id
                </h1>
                <span dir="rtl" lang="ar" className="font-arabic text-2xl font-bold text-emerald-700">
                  قَوَاعِد
                </span>
              </div>
              <p className="text-sm font-medium text-slate-500">
                Quranic Arabic Reading &amp; Progressive Grammar Studio
              </p>
            </div>

            <div
              dir="rtl"
              lang="ar"
              className="rounded-2xl bg-white/75 px-4 py-2.5 font-arabic text-xl leading-[2.1] text-slate-800 ring-1 ring-slate-900/[0.06]"
            >
              بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
            </div>
          </div>

          {/* Curriculum Feature Highlights */}
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-2xl bg-white/70 p-2.5 ring-1 ring-slate-900/[0.06]">
              <Compass className="mx-auto h-4 w-4 text-emerald-600 mb-1" />
              <div className="text-xs font-extrabold text-slate-900">6,348</div>
              <div className="text-[10px] font-semibold text-slate-500">Sorted Verses</div>
            </div>
            <div className="rounded-2xl bg-white/70 p-2.5 ring-1 ring-slate-900/[0.06]">
              <Volume2 className="mx-auto h-4 w-4 text-teal-600 mb-1" />
              <div className="text-xs font-extrabold text-slate-900">Live Sync</div>
              <div className="text-[10px] font-semibold text-slate-500">Word Audio</div>
            </div>
            <div className="rounded-2xl bg-white/70 p-2.5 ring-1 ring-slate-900/[0.06]">
              <BookOpen className="mx-auto h-4 w-4 text-sky-600 mb-1" />
              <div className="text-xs font-extrabold text-slate-900">51 Rules</div>
              <div className="text-[10px] font-semibold text-slate-500">Tajweed &amp; Nahw</div>
            </div>
          </div>

          {/* Error Banner */}
          {combinedError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-2xl bg-rose-50/90 px-3.5 py-3 text-xs text-rose-900 ring-1 ring-rose-300/60"
            >
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
              <div className="flex-1 space-y-1">
                <div className="font-bold">Sign-In Issue</div>
                <p className="text-rose-800 leading-relaxed">{combinedError}</p>
              </div>
              {authError && (
                <button
                  type="button"
                  onClick={clearAuthError}
                  className="text-[11px] font-bold text-rose-700 hover:text-rose-950 cursor-pointer"
                >
                  Dismiss
                </button>
              )}
            </div>
          )}

          {/* Google SSO Area */}
          <div className="space-y-3.5 pt-1">
            {isConfigured ? (
              <div className="space-y-3">
                <div className="text-center text-xs font-semibold text-slate-600">
                  Sign in with any Google account to begin learning
                </div>

                {isVerifying ? (
                  <div className="flex h-12 items-center justify-center gap-2.5 rounded-full bg-white/90 text-sm font-bold text-slate-800 ring-1 ring-slate-900/10 shadow-xs">
                    <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
                    Verifying Google account...
                  </div>
                ) : (
                  <div className="relative flex min-h-[48px] items-center justify-center">
                    {scriptLoading && (
                      <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                        <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
                        Loading Google Sign-In...
                      </div>
                    )}
                    <div
                      ref={buttonHostRef}
                      className={`flex w-full justify-center ${scriptLoading ? 'hidden' : ''}`}
                    />
                  </div>
                )}

                <div className="flex items-center justify-center gap-1.5 text-[11px] font-medium text-slate-500">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                  <span>Open to any valid Google account • Verified via Google SSO</span>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl bg-amber-50/90 p-4 ring-1 ring-amber-300/70 space-y-2.5 text-xs text-amber-950">
                <div className="flex items-center gap-2 font-extrabold text-amber-900">
                  <AlertCircle className="h-4 w-4 text-amber-600 shrink-0" />
                  Google SSO Client ID Needed
                </div>
                <p className="text-amber-900/90 leading-relaxed">
                  To enable <strong>Sign in with Google</strong>, set{' '}
                  <code className="rounded bg-amber-200/70 px-1.5 py-0.5 font-mono text-[11px]">
                    VITE_GOOGLE_CLIENT_ID
                  </code>{' '}
                  in your Vercel Environment Variables (or local{' '}
                  <code className="rounded bg-amber-200/70 px-1.5 py-0.5 font-mono text-[11px]">
                    .env.local
                  </code>
                  ).
                </p>
                <ol className="list-decimal list-inside space-y-1 text-[11px] text-amber-900/85">
                  <li>
                    Create an <strong>OAuth 2.0 Web Client ID</strong> in Google Cloud Console
                  </li>
                  <li>
                    Add your Vercel URL &amp; <code className="font-mono">http://localhost:5173</code>{' '}
                    to <strong>Authorized JavaScript origins</strong>
                  </li>
                  <li>
                    Add <code className="font-mono">VITE_GOOGLE_CLIENT_ID</code> and redeploy
                  </li>
                </ol>
              </div>
            )}
          </div>
        </div>

        {/* Footer trust note */}
        <div className="flex items-center justify-center gap-2 text-[11px] font-semibold text-slate-500">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
          <span>Alislam.org verse numbering • Progress saved per account</span>
        </div>
      </div>
    </div>
  );
}
