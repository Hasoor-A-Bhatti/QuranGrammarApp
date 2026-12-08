import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { Keyboard, KeyboardResize, KeyboardStyle } from '@capacitor/keyboard';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar, Style } from '@capacitor/status-bar';

export type NativeHapticStyle = 'light' | 'medium' | 'selection' | 'success';

let initialized = false;
let selectionGeneratorPrepared = false;

/**
 * Returns true only when running inside the native Capacitor iOS WKWebView shell.
 * Safely returns false in Safari, Chrome, and desktop browsers.
 */
export function isNativeIOS(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'ios';
}

/**
 * Configures native iOS chrome (StatusBar, Keyboard, Taptic selection generator)
 * and gracefully dismisses the native SplashScreen once the web app is mounted.
 * Safe no-op on web browsers and idempotent across React StrictMode double-mounts.
 */
export async function initNativeIOS(): Promise<void> {
  if (!isNativeIOS() || initialized) return;
  initialized = true;

  await Promise.allSettled([
    // Style.Light = UIStatusBarStyle.darkContent (crisp dark status bar text over Apple light #f5f5f7 webview)
    StatusBar.setStyle({ style: Style.Light }),
    StatusBar.setOverlaysWebView({ overlay: true }),
    Keyboard.setResizeMode({ mode: KeyboardResize.Body }),
    Keyboard.setStyle({ style: KeyboardStyle.Light }),
    Keyboard.setAccessoryBarVisible({ isVisible: false }),
    Haptics.selectionStart().then(() => {
      selectionGeneratorPrepared = true;
    }),
  ]);

  // Wait two animation frames so the first React paint is settled before fading out the splash screen.
  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
  });

  try {
    await SplashScreen.hide({ fadeOutDuration: 240 });
  } catch {
    // Ignore if splash screen was already auto-hidden.
  }
}

/**
 * Dynamically syncs the native iOS StatusBar and Keyboard appearance with the active Light/Dark theme.
 */
export async function setNativeIOSTheme(mode: 'light' | 'dark'): Promise<void> {
  if (!isNativeIOS()) return;
  await Promise.allSettled([
    // Style.Dark = light status bar text on #050816; Style.Light = dark text on #f8fafc
    StatusBar.setStyle({ style: mode === 'dark' ? Style.Dark : Style.Light }),
    Keyboard.setStyle({ style: mode === 'dark' ? KeyboardStyle.Dark : KeyboardStyle.Light }),
  ]);
}

/**
 * Triggers a native iOS Taptic Engine haptic cue. Silent no-op on web browsers.
 */
export function triggerHaptic(style: NativeHapticStyle = 'light'): void {
  if (!isNativeIOS()) return;

  switch (style) {
    case 'light':
      void Haptics.impact({ style: ImpactStyle.Light }).catch(() => {});
      break;
    case 'medium':
      void Haptics.impact({ style: ImpactStyle.Medium }).catch(() => {});
      break;
    case 'selection':
      if (selectionGeneratorPrepared) {
        void Haptics.selectionChanged().catch(() => {});
      } else {
        void Haptics.selectionStart()
          .then(() => {
            selectionGeneratorPrepared = true;
            return Haptics.selectionChanged();
          })
          .catch(() => {});
      }
      break;
    case 'success':
      void Haptics.notification({ type: NotificationType.Success }).catch(() => {});
      break;
  }
}
