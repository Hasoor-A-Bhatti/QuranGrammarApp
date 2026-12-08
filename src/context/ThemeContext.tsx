import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { setNativeIOSTheme, triggerHaptic } from '../utils/nativeIos';

export type AppThemeMode = 'light' | 'dark';

const THEME_STORAGE_KEY = 'qawaid_theme_mode_v1';

interface ThemeContextValue {
  theme: AppThemeMode;
  isDark: boolean;
  setTheme: (next: AppThemeMode) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function loadInitialTheme(): AppThemeMode {
  if (typeof window === 'undefined') return 'light';
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // Ignore storage access errors
  }
  return 'light';
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<AppThemeMode>(() => loadInitialTheme());

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;

    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', theme === 'dark' ? '#050816' : '#f8fafc');
    }

    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors
    }

    void setNativeIOSTheme(theme);

    // Notify all mounted WebGL2 Liquid Glass hosts so they re-sample surface & fill colours seamlessly
    const notifyGlass = () => {
      document.querySelectorAll('[data-glass-host]').forEach((el) => {
        el.dispatchEvent(new Event('glass-measure'));
      });
    };
    const rafId = requestAnimationFrame(notifyGlass);
    const timerId = window.setTimeout(notifyGlass, 300);
    return () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
    };
  }, [theme]);

  const setTheme = useCallback((next: AppThemeMode) => {
    triggerHaptic('selection');
    setThemeState(next);
  }, []);

  const toggleTheme = useCallback(() => {
    triggerHaptic('selection');
    setThemeState((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme,
      isDark: theme === 'dark',
      setTheme,
      toggleTheme,
    }),
    [theme, setTheme, toggleTheme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useAppTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useAppTheme must be used within a ThemeProvider');
  }
  return ctx;
}
