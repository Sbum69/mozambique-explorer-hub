import type { ExpoConfig } from "expo/config";
const prod = process.env.APP_VARIANT === "production";
const id = prod ? "com.rovumago.app" : "com.rovumago.travel.dev";
const projectId = process.env.EAS_PROJECT_ID;
if (
  process.env.EAS_BUILD === "true" &&
  (!process.env.EXPO_PUBLIC_SITE_URL ||
    !process.env.EXPO_PUBLIC_SUPABASE_URL ||
    !process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY)
) {
  throw Error("Set the three public variables from .env.example in the selected EAS environment.");
}
const config: ExpoConfig = {
  ...(projectId ? { extra: { eas: { projectId } } } : {}),
  name: prod ? "Rovuma GO" : "Rovuma GO Dev",
  slug: "rovuma-go-native",
  platforms: ["ios", "android"],
  scheme: prod ? "rovumago" : "rovumago-dev",
  version: "0.1.0",
  userInterfaceStyle: "automatic",
  icon: "./assets/icon-ios-1024.png",
  ios: {
    bundleIdentifier: id,
    buildNumber: "1",
    supportsTablet: true,
    infoPlist: { NSAppTransportSecurity: { NSAllowsArbitraryLoads: false } },
    privacyManifests: {
      NSPrivacyTracking: false,
      NSPrivacyTrackingDomains: [],
      NSPrivacyAccessedAPITypes: [
        {
          NSPrivacyAccessedAPIType: "NSPrivacyAccessedAPICategoryUserDefaults",
          NSPrivacyAccessedAPITypeReasons: ["CA92.1"],
        },
      ],
    },
  },
  android: {
    package: id,
    versionCode: 1,
    allowBackup: false,
    adaptiveIcon: {
      foregroundImage: "./assets/icon-transparent-753.png",
      backgroundColor: "#F4EEE2",
    },
    blockedPermissions: [
      "android.permission.RECORD_AUDIO",
      "android.permission.USE_BIOMETRIC",
      "android.permission.USE_FINGERPRINT",
      "android.permission.DETECT_SCREEN_CAPTURE",
      ...(prod
        ? [
            "android.permission.ACCESS_LOCAL_NETWORK",
            "android.permission.CHANGE_WIFI_MULTICAST_STATE",
          ]
        : []),
      "android.permission.READ_MEDIA_VIDEO",
      "android.permission.READ_MEDIA_IMAGES",
      "android.permission.READ_EXTERNAL_STORAGE",
      "android.permission.WRITE_EXTERNAL_STORAGE",
      "android.permission.ACCESS_BACKGROUND_LOCATION",
      "android.permission.SYSTEM_ALERT_WINDOW",
      "android.permission.POST_NOTIFICATIONS",
      "com.google.android.gms.permission.AD_ID",
    ],
  },
  plugins: [
    "expo-router",
    "expo-font",
    ["expo-secure-store", { configureAndroidBackup: true, faceIDPermission: false }],
    [
      "expo-splash-screen",
      {
        image: "./assets/icon-transparent-753.png",
        imageWidth: 132,
        backgroundColor: "#F4EEE2",
        dark: { backgroundColor: "#0B1512" },
      },
    ],
    [
      "expo-image-picker",
      {
        photosPermission: "Choose a photo to share a local activity or submit evidence.",
        cameraPermission: "Take a photo for a community activity or a travel challenge.",
        microphonePermission: false,
      },
    ],
    [
      "expo-location",
      {
        locationAlwaysAndWhenInUsePermission: false,
        locationAlwaysPermission: false,
        motionUsagePermission: false,
        locationFullAccuracyPermission: false,
        locationWhenInUsePermission:
          "Use your location once to show your position or check a travel photo.",
      },
    ],
  ],
  updates: { enabled: false },
};
export default config;
