import type { CapacitorConfig } from '@capacitor/cli';

const PRODUCTION_WEB_URL = process.env.OLDVERSE_MOBILE_URL || 'https://oldverse-tv.vercel.app';

const config: CapacitorConfig = {
  appId: 'in.theoldverse.tv',
  appName: 'Oldverse TV',
  webDir: 'www',
  backgroundColor: '#08080A',
  server: {
    // Hybrid Native Architecture: loads live Oldverse TV web app with full Capacitor native bridge
    // Preserves HttpOnly + SameSite=Lax Supabase session cookies, CSRF tokens, and shared Vercel APIs
    url: PRODUCTION_WEB_URL,
    cleartext: false,
    androidScheme: 'https',
    iosScheme: 'https',
    errorPath: 'index.html',
    allowNavigation: [
      'oldverse-tv.vercel.app',
      'theoldverse.tv',
      '*.theoldverse.tv',
      'res.cloudinary.com',
      '*.supabase.co'
    ]
  },
  android: {
    backgroundColor: '#08080A',
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
    initialFocus: true
  },
  ios: {
    backgroundColor: '#08080A',
    contentInset: 'automatic',
    allowsLinkPreview: false,
    scrollEnabled: true,
    preferredContentMode: 'mobile',
    limitsNavigationsToAppBoundDomains: false
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1800,
      launchAutoHide: true,
      launchFadeOutDuration: 350,
      backgroundColor: '#08080A',
      androidSplashResourceName: 'splash',
      androidScaleType: 'CENTER_CROP',
      showSpinner: false,
      splashFullScreen: true,
      splashImmersive: true
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#08080A',
      overlaysWebView: false
    },
    Keyboard: {
      resize: 'body',
      resizeOnFullScreen: true
    },
    PushNotifications: {
      presentationOptions: ['badge', 'sound', 'alert']
    }
  }
};

export default config;
