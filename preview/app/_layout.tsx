// Design preview root (PRESENCE_PREVIEW=1, web only): real screens with sample data, so
// layouts can be screenshotted in both themes. See preview/README.md.
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { SessionContext } from '@/features/auth/session';
import { useAppFonts } from '@/ui/fonts';
import { useStackOptions } from '@/ui/navigation';
import { saveThemePreference } from '@/ui/preferences';
import { ThemeProvider } from '@/ui/ThemeProvider';

import { ME, seed } from '../fixtures';

const theme = new URLSearchParams(globalThis.location?.search ?? '').get('theme');
saveThemePreference(theme === 'dark' ? 'dark' : 'light');

const client = new QueryClient({
  defaultOptions: { queries: { staleTime: Infinity, retry: false, refetchInterval: false } },
});
seed(client);

const signedIn = { session: { user: { id: ME } } as never, isLoading: false };
const signedOut = { session: null, isLoading: false };
const path = globalThis.location?.pathname ?? '';

function Screens() {
  const options = useStackOptions();
  return (
    <Stack screenOptions={options}>
      <Stack.Screen name="map" options={{ headerShown: false }} />
      <Stack.Screen name="settings" options={{ title: 'Ajustes' }} />
      <Stack.Screen name="circles/[id]" options={{ title: 'Círculo' }} />
      <Stack.Screen name="sign-in" options={{ headerShown: false }} />
      <Stack.Screen name="register" options={{ headerShown: false }} />
      <Stack.Screen name="onboarding" options={{ headerShown: false }} />
    </Stack>
  );
}

export default function PreviewLayout() {
  const fonts = useAppFonts();
  if (!fonts) return null;
  return (
    <GestureHandlerRootView style={styles.root}>
      <ThemeProvider>
        <QueryClientProvider client={client}>
          <SessionContext.Provider
            value={path.includes('sign-in') || path.includes('register') ? signedOut : signedIn}
          >
            <Screens />
          </SessionContext.Provider>
        </QueryClientProvider>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({ root: { flex: 1 } });
