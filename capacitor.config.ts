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
    backgroundColor: '#f8fafc',
  },
  plugins: {
    StatusBar: {
      // Capacitor Style.Light maps to UIStatusBarStyle.darkContent (crisp dark status bar text over Apple light #f5f5f7).
      style: 'LIGHT',
      overlaysWebView: true,
    },
    SplashScreen: {
      launchShowDuration: 1200,
      launchAutoHide: true,
      backgroundColor: '#050816',
      showSpinner: false,
    },
    Keyboard: {
      resize: KeyboardResize.Body,
      style: KeyboardStyle.Light,
    },
  },
};

export default config;
