// Must be first: defines the background location task at module load, also when the OS
// starts the app without UI (CONTRIBUTING.md, "Reglas de la app").
import '@/location/task';

import { QueryClientProvider } from '@tanstack/react-query';
import { SplashScreen, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { SessionProvider, useSession } from '@/features/auth/session';
import { queryClient } from '@/lib/query';
import { supabaseConfigMissing } from '@/lib/supabase';
import { Body, Screen, Title } from '@/ui/components';

SplashScreen.preventAutoHideAsync();

function RootNavigator() {
  const { session, isLoading } = useSession();
  if (isLoading) return null; // the splash screen stays visible
  SplashScreen.hide();

  const signedIn = session !== null;
  return (
    <Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal' }}>
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="sign-in" options={{ title: 'Iniciar sesión' }} />
        <Stack.Screen name="register" options={{ title: 'Crear cuenta' }} />
      </Stack.Protected>
      <Stack.Protected guard={signedIn}>
        <Stack.Screen name="(app)" options={{ headerShown: false }} />
      </Stack.Protected>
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

export default function RootLayout() {
  return (
    <QueryClientProvider client={queryClient}>
      <StatusBar style="dark" />
      {supabaseConfigMissing.length > 0 ? (
        <MissingConfig />
      ) : (
        <SessionProvider>
          <RootNavigator />
        </SessionProvider>
      )}
    </QueryClientProvider>
  );
}
