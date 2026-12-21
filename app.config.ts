// Copyright © 2026 Quisoft One. Todos los derechos reservados.
import { existsSync } from 'node:fs';

import type { ConfigContext, ExpoConfig } from 'expo/config';

import pkg from './package.json';
import releases from './src/lib/releases.json';

// Expo CLI loads .env automatically. Only EXPO_PUBLIC_* values may reach the app bundle.
// Bundle id pending owner confirmation (docs/05-plan-por-fases.md, phase 0).
const BUNDLE_ID = 'com.presence.app';
// CI sets PRESENCE_BUILD_NUMBER (minutes since 2026-01-01); local builds use 1.
const BUILD_NUMBER = Number(process.env.PRESENCE_BUILD_NUMBER ?? '1') || 1;

// EAS Update (free plan): the app downloads JavaScript-only changes on launch, without a
// new APK/IPA (docs/06-distribucion.md, "Actualizaciones de la app"). Not secret.
const EAS_PROJECT_ID = '1a866af6-4071-4496-bce3-7f3eac0b5fcd';
const EXPO_OWNER = 'quisoft-one';
const UPDATE_CHANNEL = 'production';
// System text for the microphone (docs/03-permisos.md, "Textos del sistema").
// Direct push on Android (docs/PUSH-ANDROID.md). Firebase's google-services.json holds public
// identifiers, not secrets. Without the file the build is exactly as before and the app keeps
// using ntfy: nothing changes until the owner adds it.
const GOOGLE_SERVICES_FILE = './google-services.json';
const PUSH_ENABLED = existsSync(GOOGLE_SERVICES_FILE);
const MICROPHONE_TEXT =
  'Presence usa el micrófono solo mientras grabas una nota de voz en un chat.';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'Presence',
  slug: 'presence',
  owner: EXPO_OWNER,
  version: pkg.version,
  // An update only reaches installs with the same version. Bump package.json "version"
  // whenever a native change ships (new library, permission, plugin): that needs a new APK/IPA.
  runtimeVersion: { policy: 'appVersion' },
  updates: {
    url: `https://u.expo.dev/${EAS_PROJECT_ID}`,
    // No EAS Build here: the channel goes in the request headers (Expo docs, CNG builds).
    requestHeaders: { 'expo-channel-name': UPDATE_CHANNEL },
    checkAutomatically: 'ON_LOAD',
    // Start right away with what is installed; a downloaded update applies on next launch.
    fallbackToCacheTimeout: 0,
  },
  // The update's notes ride in its manifest so the running app can show them before applying.
  extra: {
    ...config.extra,
    eas: { projectId: EAS_PROJECT_ID },
    latestRelease: releases[0],
    pushEnabled: PUSH_ENABLED,
  },
  orientation: 'portrait',
  icon: './assets/images/icon.png',
  scheme: 'presence',
  userInterfaceStyle: 'automatic',
  ios: {
    bundleIdentifier: BUNDLE_ID,
    buildNumber: String(BUILD_NUMBER),
    icon: './assets/images/icon.png',
    supportsTablet: false,
  },
  android: {
    package: BUNDLE_ID,
    versionCode: BUILD_NUMBER,
    adaptiveIcon: {
      backgroundColor: '#0B1020',
      foregroundImage: './assets/images/android-icon-foreground.png',
      backgroundImage: './assets/images/android-icon-background.png',
      monochromeImage: './assets/images/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
    ...(PUSH_ENABLED ? { googleServicesFile: GOOGLE_SERVICES_FILE } : {}),
    // Not added by any plugin: battery exclusion request, optional activity detection and
    // installing a newer APK downloaded by the app (src/lib/apk-install.ts; Android asks the person
    // first). If Presence ever ships on Google Play, drop REQUEST_INSTALL_PACKAGES there: the
    // store updates the app and does not allow that permission for apps like this one.
    permissions: [
      'android.permission.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS',
      'android.permission.ACTIVITY_RECOGNITION',
      'android.permission.REQUEST_INSTALL_PACKAGES',
    ],
  },
  plugins: [
    // PRESENCE_PREVIEW=1 serves the design preview (preview/README.md) instead of the app;
    // never set in app builds.
    process.env.PRESENCE_PREVIEW === '1'
      ? ['expo-router', { root: './preview/app' }]
      : 'expo-router',
    'expo-dev-client',
    './plugins/with-android-release-signing',
    'expo-sqlite',
    // Chat videos with sound (no background playback or picture in picture).
    'expo-video',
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
        // White silhouette for the status bar and the notification header (also used by the
        // location service notification). Without it Android shrinks the full-color launcher icon.
        icon: './assets/images/notification-icon.png',
        color: '#4F46E5',
      },
    ],
    [
      'expo-image-picker',
      {
        // Only the system photo picker is used: no camera. The microphone text must match
        // expo-audio's below: `false` here would block RECORD_AUDIO and break voice notes.
        photosPermission:
          'Presence usa tus fotos solo cuando eliges una para tu perfil o para enviarla en un chat.',
        cameraPermission: false,
        microphonePermission: MICROPHONE_TEXT,
      },
    ],
    [
      'expo-audio',
      {
        // Voice notes in chats (docs/03-permisos.md). Recording and playback stay in the
        // foreground: no background audio service or extra notification.
        microphonePermission: MICROPHONE_TEXT,
        recordAudioAndroid: true,
        enableBackgroundRecording: false,
        enableBackgroundPlayback: false,
      },
    ],
    [
      'expo-splash-screen',
      {
        backgroundColor: '#0B1020',
        image: './assets/images/splash-icon.png',
        // Android 12+ draws the image inside a circle: the art keeps to 46 % of its width (92 dp of the 96 dp radius).
        imageWidth: 200,
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },
});
