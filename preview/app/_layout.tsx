// Design preview root (PRESENCE_PREVIEW=1, web only): real screens with sample data, so
// layouts can be screenshotted in both themes. See preview/README.md.
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { SessionContext } from '@/features/auth/session';
import { FamilyGate } from '@/features/family/FamilyGate';
import { useAppFonts } from '@/ui/fonts';
import { useStackOptions } from '@/ui/navigation';
import { saveThemePreference } from '@/ui/preferences';
import { ThemeProvider } from '@/ui/ThemeProvider';
import { WhatsNewSheet } from '@/ui/UpdateSheet';

import { ME, seed } from '../fixtures';

const theme = new URLSearchParams(globalThis.location?.search ?? '').get('theme');
saveThemePreference(theme === 'dark' ? 'dark' : 'light');

const client = new QueryClient({
  defaultOptions: {
    queries: { staleTime: Infinity, retry: false, retryOnMount: false, refetchInterval: false },
  },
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
      <Stack.Screen name="sign-in" options={{ headerShown: false }} />
      <Stack.Screen name="register" options={{ headerShown: false }} />
      <Stack.Screen name="onboarding" options={{ headerShown: false }} />
      <Stack.Screen name="circles/index" options={{ title: 'Mis círculos' }} />
      <Stack.Screen name="pause" options={{ title: 'Pausa' }} />
      <Stack.Screen name="places" options={{ title: 'Lugares' }} />
      <Stack.Screen name="circles/new" options={{ title: 'Nuevo círculo' }} />
      <Stack.Screen name="circles/join" options={{ title: 'Unirme a un círculo' }} />
      <Stack.Screen name="circles/[id]" options={{ title: 'Círculo' }} />
      <Stack.Screen name="settings/index" options={{ title: 'Ajustes' }} />
      <Stack.Screen name="settings/profile" options={{ title: 'Perfil' }} />
      <Stack.Screen name="settings/permissions" options={{ title: 'Estado de permisos' }} />
      <Stack.Screen name="settings/notifications" options={{ title: 'Avisos de mensajes' }} />
      <Stack.Screen name="settings/password" options={{ title: 'Contraseña' }} />
      <Stack.Screen name="settings/about" options={{ title: 'Acerca de' }} />
      <Stack.Screen name="settings/releases" options={{ title: 'Historial de versiones' }} />
      <Stack.Screen name="settings/diagnostics" options={{ title: 'Diagnóstico' }} />
      <Stack.Screen name="settings/report" options={{ title: 'Informar de un problema' }} />
      <Stack.Screen name="settings/help" options={{ title: 'Centro de ayuda' }} />
      <Stack.Screen name="settings/privacy" options={{ title: 'Privacidad y datos' }} />
      <Stack.Screen name="settings/licenses" options={{ title: 'Licencias' }} />
      <Stack.Screen name="settings/terms" options={{ title: 'Términos de uso' }} />
      <Stack.Screen name="chats/index" options={{ title: 'Chats' }} />
      <Stack.Screen name="chats/[id]" options={{ title: 'Chat' }} />
      <Stack.Screen name="chats/new-group" options={{ title: 'Nuevo grupo' }} />
      <Stack.Screen name="chats/new" options={{ title: 'Nuevo chat' }} />
      <Stack.Screen name="chats/media" options={{ title: 'Fotos del chat' }} />
      <Stack.Screen name="legal/index" options={{ title: 'Legal' }} />
      <Stack.Screen name="legal/[doc]" options={{ title: 'Documento' }} />
      <Stack.Screen name="legal/licencias" options={{ title: 'Licencias' }} />
      <Stack.Screen name="legal-gate" options={{ title: 'Ajustes' }} />
      <Stack.Screen name="crash" options={{ title: 'Error' }} />
      <Stack.Screen name="family/join" options={{ title: 'Círculo familiar' }} />
      <Stack.Screen name="family/info" options={{ title: 'Círculo familiar' }} />
      <Stack.Screen name="family/requests" options={{ title: 'Solicitudes de pausa' }} />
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
            <WhatsNewSheet />
            <FamilyGate />
          </SessionContext.Provider>
        </QueryClientProvider>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({ root: { flex: 1 } });
