import type { CapacitorConfig } from "@capacitor/cli";

/**
 * Rovuma GO for iOS and Android (docs/LOJAS.md). Phase 1: the native shell loads the published web app
 * (the same code and data, updated without a store release) and adds native features through the
 * Capacitor bridge: push, location, camera, share and deep links. mobile/www holds only the local page
 * shown when there is no connection (errorPath).
 *
 * APP_URL must equal CANONICAL_ORIGIN (src/lib/brand-domain.ts): capacitor-config.test.ts checks it, so
 * turning on BRAND_DOMAIN_LIVE also moves the app to rovumago.com (then run `bunx cap sync`).
 */
export const APP_URL = "https://exploreekaya.com";
const host = new URL(APP_URL).hostname;

const config: CapacitorConfig = {
  // To confirm with the owner before the first store upload: it can never change afterwards.
  appId: "com.rovumago.app",
  appName: "Rovuma GO",
  webDir: "mobile/www",
  server: {
    url: APP_URL,
    // Both domains open inside the app during the switch (301 from the old one).
    allowNavigation: [host, "exploreekaya.com", "rovumago.com", "www.rovumago.com"],
    errorPath: "offline.html",
    androidScheme: "https",
  },
  ios: {
    contentInset: "never",
    limitsNavigationsToAppBoundDomains: false,
  },
  android: {
    allowMixedContent: false,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1200,
      launchAutoHide: true,
      backgroundColor: "#F4EEE2",
      showSpinner: false,
    },
    PushNotifications: {
      presentationOptions: ["badge", "sound", "alert"],
    },
  },
};

export default config;
