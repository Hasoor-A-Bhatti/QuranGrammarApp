import type { CapacitorConfig } from '@capacitor/cli';
import { KeyboardResize, KeyboardStyle } from '@capacitor/keyboard';

const config: CapacitorConfig = {
  appId: 'com.qawaid.qurangrammar',
  appName: "Qawa'id",
  webDir: 'dist',
  ios: {
    contentInset: 'never',
    preferredContentMode: 'mobile',
    allowsLinkPreview: false,
    scrollEnabled: false,
    backgroundColor: '#070b18',
  },
  plugins: {
    StatusBar: {
      // Capacitor Style.Dark maps to UIStatusBarStyle.lightContent (crisp white status bar text over deep blue #070b18).
      style: 'DARK',
      overlaysWebView: true,
    },
    SplashScreen: {
      launchShowDuration: 1200,
      launchAutoHide: true,
      backgroundColor: '#070b18',
      showSpinner: false,
    },
    Keyboard: {
      resize: KeyboardResize.Body,
      style: KeyboardStyle.Dark,
    },
  },
};

export default config;
