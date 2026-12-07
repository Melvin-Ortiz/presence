import type { ConfigContext, ExpoConfig } from 'expo/config';

// Expo CLI loads .env automatically. Only EXPO_PUBLIC_* values may reach the app bundle.
// Bundle id pending owner confirmation (docs/05-plan-por-fases.md, phase 0).
const BUNDLE_ID = 'com.presence.app';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'Presence',
  slug: 'presence',
  version: '0.1.0',
  orientation: 'portrait',
  icon: './assets/images/icon.png',
  scheme: 'presence',
  userInterfaceStyle: 'light',
  ios: {
    bundleIdentifier: BUNDLE_ID,
    icon: './assets/expo.icon',
    supportsTablet: false,
  },
  android: {
    package: BUNDLE_ID,
    adaptiveIcon: {
      backgroundColor: '#E6F4FE',
      foregroundImage: './assets/images/android-icon-foreground.png',
      backgroundImage: './assets/images/android-icon-background.png',
      monochromeImage: './assets/images/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
  },
  plugins: [
    'expo-router',
    'expo-dev-client',
    './plugins/with-android-release-signing',
    'expo-sqlite',
    [
      'expo-image-picker',
      {
        // Only the system photo picker is used: no camera, no microphone.
        photosPermission: 'Presence usa tus fotos solo para que elijas tu foto de perfil.',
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
