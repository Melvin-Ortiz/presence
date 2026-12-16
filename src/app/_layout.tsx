// Copyright © 2026 Quisoft One. Todos los derechos reservados.
// Must be first: defines the background location task at module load, also when the OS
// starts the app without UI (CONTRIBUTING.md, "Reglas de la app").
import '@/location/task';
// Places: arrival and departure notices from geofencing (D35).
import '@/features/places/task';
// Second: starts the app-start clock before anything renders.
import { markAppReady } from '@/lib/telemetry/perf';

import { QueryClientProvider } from '@tanstack/react-query';
import { SplashScreen, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { SessionProvider, useSession } from '@/features/auth/session';
import { queryClient } from '@/lib/query';
import { supabaseConfigMissing } from '@/lib/supabase';
import { TelemetryBridge } from '@/lib/telemetry/TelemetryBridge';
import { Body, Screen, Title } from '@/ui/components';
import { useAppFonts } from '@/ui/fonts';
import { useStackOptions } from '@/ui/navigation';
import { ErrorScreen } from '@/ui/ErrorScreen';
import { ThemeProvider, useTheme } from '@/ui/ThemeProvider';

SplashScreen.preventAutoHideAsync();

function RootNavigator() {
  const { session, isLoading } = useSession();
  const fontsReady = useAppFonts();
  const stackOptions = useStackOptions();
  if (isLoading || !fontsReady) return null; // the splash screen stays visible
  SplashScreen.hide();
  markAppReady();

  const signedIn = session !== null;
  return (
    <Stack screenOptions={stackOptions}>
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="sign-in" options={{ title: 'Iniciar sesión', headerShown: false }} />
        <Stack.Screen name="register" options={{ title: 'Crear cuenta', headerShown: false }} />
      </Stack.Protected>
      <Stack.Protected guard={signedIn}>
        <Stack.Screen name="(app)" options={{ headerShown: false }} />
      </Stack.Protected>
      {/* Public: legal documents are readable signed in or out. */}
      <Stack.Screen name="legal/index" options={{ title: 'Legal' }} />
      <Stack.Screen name="legal/[doc]" options={{ title: 'Documento' }} />
      <Stack.Screen name="legal/licencias" options={{ title: 'Licencias' }} />
    </Stack>
  );
}

function MissingConfig() {
  SplashScreen.hide();
  return (
    <Screen>
      <Title>Hola Presence</Title>
      <Body>Falta configurar: {supabaseConfigMissing.join(', ')}.</Body>
      <Body muted>
        Revisa el archivo .env o los secretos del workflow (docs/06-distribucion.md).
      </Body>
    </Screen>
  );
}

function ThemedStatusBar() {
  const t = useTheme();
  return <StatusBar style={t.scheme === 'dark' ? 'light' : 'dark'} />;
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <ThemeProvider>
        <QueryClientProvider client={queryClient}>
          <ThemedStatusBar />
          {supabaseConfigMissing.length > 0 ? (
            <MissingConfig />
          ) : (
            <SessionProvider>
              <TelemetryBridge />
              <RootNavigator />
            </SessionProvider>
          )}
        </QueryClientProvider>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({ root: { flex: 1 } });

/** A screen that throws shows a retry screen instead of closing the app (expo-router). */
export const ErrorBoundary = ErrorScreen;
