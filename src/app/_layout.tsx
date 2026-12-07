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
import { useAppFonts } from '@/ui/fonts';
import { ThemeProvider, useTheme } from '@/ui/ThemeProvider';

SplashScreen.preventAutoHideAsync();

function RootNavigator() {
  const { session, isLoading } = useSession();
  const fontsReady = useAppFonts();
  const t = useTheme();
  if (isLoading || !fontsReady) return null; // the splash screen stays visible
  SplashScreen.hide();

  const signedIn = session !== null;
  return (
    <Stack
      screenOptions={{
        headerBackButtonDisplayMode: 'minimal',
        headerShadowVisible: false,
        headerStyle: { backgroundColor: t.colors.background },
        headerTintColor: t.colors.text,
        headerTitleStyle: { fontFamily: t.typography.subheading.fontFamily, fontSize: 17 },
        contentStyle: { backgroundColor: t.colors.background },
      }}
    >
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

function ThemedStatusBar() {
  const t = useTheme();
  return <StatusBar style={t.scheme === 'dark' ? 'light' : 'dark'} />;
}

export default function RootLayout() {
  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <ThemedStatusBar />
        {supabaseConfigMissing.length > 0 ? (
          <MissingConfig />
        ) : (
          <SessionProvider>
            <RootNavigator />
          </SessionProvider>
        )}
      </QueryClientProvider>
    </ThemeProvider>
  );
}
