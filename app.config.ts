import type { ConfigContext, ExpoConfig } from 'expo/config';

import pkg from './package.json';

// Expo CLI loads .env automatically. Only EXPO_PUBLIC_* values may reach the app bundle.
// Bundle id pending owner confirmation (docs/05-plan-por-fases.md, phase 0).
const BUNDLE_ID = 'com.presence.app';
// CI sets PRESENCE_BUILD_NUMBER (minutes since 2026-01-01); local builds use 1.
const BUILD_NUMBER = Number(process.env.PRESENCE_BUILD_NUMBER ?? '1') || 1;

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'Presence',
  slug: 'presence',
  version: pkg.version,
  orientation: 'portrait',
  icon: './assets/images/icon.png',
  scheme: 'presence',
  userInterfaceStyle: 'automatic',
  ios: {
    bundleIdentifier: BUNDLE_ID,
    buildNumber: String(BUILD_NUMBER),
    icon: './assets/expo.icon',
    supportsTablet: false,
  },
  android: {
    package: BUNDLE_ID,
    versionCode: BUILD_NUMBER,
    adaptiveIcon: {
      backgroundColor: '#E6F4FE',
      foregroundImage: './assets/images/android-icon-foreground.png',
      backgroundImage: './assets/images/android-icon-background.png',
      monochromeImage: './assets/images/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
    // Not added by any plugin: battery exclusion request and optional activity detection.
    permissions: [
      'android.permission.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS',
      'android.permission.ACTIVITY_RECOGNITION',
    ],
  },
  plugins: [
    'expo-router',
    'expo-dev-client',
    './plugins/with-android-release-signing',
    'expo-sqlite',
    // Map with free OpenFreeMap tiles (docs/07-costo-cero.md).
    '@maplibre/maplibre-react-native',
    [
      'expo-location',
      {
        // System texts: docs/03-permisos.md ("Textos del sistema").
        locationWhenInUsePermission:
          'Presence usa tu ubicación para mostrarte en el mapa a las personas de tu círculo.',
        locationAlwaysAndWhenInUsePermission:
          'Presence usa tu ubicación en segundo plano para que tu círculo vea dónde estás aunque la app esté cerrada. Puedes pausarlo cuando quieras.',
        motionUsagePermission:
          'Presence detecta si caminas o vas en vehículo para ahorrar batería y mostrar tu estado a tu círculo.',
        isIosBackgroundLocationEnabled: true,
        isAndroidBackgroundLocationEnabled: true,
        isAndroidForegroundServiceEnabled: true,
      },
    ],
    [
      'expo-notifications',
      {
        // No APNs without a paid Apple account: keep aps-environment out (docs/09-decisiones.md, D5).
        enableRemoteNotifications: false,
      },
    ],
    [
      'expo-image-picker',
      {
        // Only the system photo picker is used: no camera, no microphone.
        photosPermission:
          'Presence usa tus fotos solo cuando eliges una para tu perfil o para enviarla en un chat.',
        cameraPermission: false,
        microphonePermission: false,
      },
    ],
    [
      'expo-splash-screen',
      {
        backgroundColor: '#208AEF',
        image: './assets/images/splash-icon.png',
        imageWidth: 76,
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },
});
