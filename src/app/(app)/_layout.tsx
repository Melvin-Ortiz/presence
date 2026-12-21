import { Stack, usePathname } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { useUserId } from '@/features/auth/session';
import { usePresenceHeartbeat } from '@/features/friends/hooks';
import { FamilyGate } from '@/features/family/FamilyGate';
import { LegalUpdateGate } from '@/features/legal/LegalUpdateGate';
import { NtfySetupSheet } from '@/features/notifications/NtfySetupSheet';
import { usePush } from '@/features/notifications/usePush';
import { useAutoUpdates } from '@/lib/app-updates';
import { useSharingLifecycle } from '@/location/lifecycle';
import { useSyncPermissionStatus } from '@/permissions/use-permissions';
import { useCrashWatch } from '@/features/safety/useCrashWatch';
import { useStackOptions } from '@/ui/navigation';
import { ErrorScreen } from '@/ui/ErrorScreen';
import { OfflineBanner } from '@/ui/OfflineBanner';
import { ApkUpdateBanner } from '@/ui/ApkUpdateBanner';
import { UpdateBanner } from '@/ui/UpdateBanner';
import { UpdateReadySheet, WhatsNewSheet } from '@/ui/UpdateSheet';

export default function AppLayout() {
  const userId = useUserId();
  useSyncPermissionStatus(userId);
  useSharingLifecycle(userId);
  useAutoUpdates();
  usePresenceHeartbeat(userId);
  usePush(userId);
  const stackOptions = useStackOptions();
  // The map shows these notices inside its own layout (MapBanners), so they don't overlap it.
  const onMap = usePathname() === '/';
  useCrashWatch();
  return (
    <View style={styles.root}>
      <Stack screenOptions={stackOptions}>
        <Stack.Screen name="index" options={{ title: 'Mapa', headerShown: false }} />
        <Stack.Screen name="circles/index" options={{ title: 'Mis círculos' }} />
        <Stack.Screen name="pause" options={{ title: 'Pausa', presentation: 'modal' }} />
        <Stack.Screen name="places" options={{ title: 'Lugares' }} />
        <Stack.Screen name="day" options={{ title: 'Tu día' }} />
        <Stack.Screen name="trip" options={{ title: 'Voy en camino' }} />
        <Stack.Screen
          name="crash-check"
          options={{ title: '¿Estás bien?', headerShown: false, gestureEnabled: false }}
        />
        <Stack.Screen name="family/join" options={{ title: 'Círculo familiar' }} />
        <Stack.Screen name="family/info" options={{ title: 'Círculo familiar' }} />
        <Stack.Screen name="family/requests" options={{ title: 'Solicitudes de pausa' }} />
        <Stack.Screen name="circles/new" options={{ title: 'Nuevo círculo' }} />
        <Stack.Screen name="circles/join" options={{ title: 'Unirme a un círculo' }} />
        <Stack.Screen name="circles/[id]" options={{ title: 'Círculo' }} />
        <Stack.Screen name="circles/invite-friends" options={{ title: 'Invitar amigos' }} />
        <Stack.Screen name="friends/index" options={{ title: 'Amigos' }} />
        <Stack.Screen name="friends/add" options={{ title: 'Agregar amigos' }} />
        <Stack.Screen name="people/[id]" options={{ title: 'Perfil' }} />
        <Stack.Screen name="settings/social" options={{ title: 'Privacidad social' }} />
        <Stack.Screen name="settings/blocked" options={{ title: 'Bloqueados' }} />
        <Stack.Screen name="settings/notices" options={{ title: 'Avisos y reportes' }} />
        <Stack.Screen name="report" options={{ title: 'Reportar', presentation: 'modal' }} />
        <Stack.Screen name="admin/index" options={{ title: 'Moderación' }} />
        <Stack.Screen name="admin/report/[id]" options={{ title: 'Reporte' }} />
        <Stack.Screen name="admin/metrics" options={{ title: 'Métricas' }} />
        <Stack.Screen name="admin/users" options={{ title: 'Cuentas' }} />
        <Stack.Screen name="admin/support/index" options={{ title: 'Soporte' }} />
        <Stack.Screen name="admin/support/[id]" options={{ title: 'Consulta' }} />
        <Stack.Screen name="settings/index" options={{ title: 'Ajustes' }} />
        <Stack.Screen name="settings/profile" options={{ title: 'Perfil' }} />
        <Stack.Screen name="settings/permissions" options={{ title: 'Estado de permisos' }} />
        <Stack.Screen name="settings/safety" options={{ title: 'Seguridad' }} />
        <Stack.Screen name="settings/notifications" options={{ title: 'Avisos de mensajes' }} />
        <Stack.Screen name="settings/password" options={{ title: 'Contraseña' }} />
        <Stack.Screen name="settings/about" options={{ title: 'Acerca de' }} />
        <Stack.Screen name="settings/releases" options={{ title: 'Historial de versiones' }} />
        <Stack.Screen name="settings/diagnostics" options={{ title: 'Diagnóstico' }} />
        <Stack.Screen name="settings/report" options={{ title: 'Informar de un problema' }} />
        <Stack.Screen name="settings/help" options={{ title: 'Centro de ayuda' }} />
        <Stack.Screen name="settings/support/index" options={{ title: 'Mis consultas' }} />
        <Stack.Screen name="settings/support/[id]" options={{ title: 'Consulta' }} />
        <Stack.Screen name="settings/ads" options={{ title: 'Anuncios' }} />
        <Stack.Screen name="settings/privacy" options={{ title: 'Privacidad y datos' }} />
        <Stack.Screen name="settings/licenses" options={{ title: 'Licencias' }} />
        <Stack.Screen name="settings/terms" options={{ title: 'Términos de uso' }} />
        <Stack.Screen name="chats/index" options={{ title: 'Chats' }} />
        <Stack.Screen name="chats/[id]" options={{ title: 'Chat' }} />
        <Stack.Screen name="chats/new-group" options={{ title: 'Nuevo grupo' }} />
        <Stack.Screen name="chats/requests" options={{ title: 'Solicitudes' }} />
        <Stack.Screen name="chats/new" options={{ title: 'Nuevo chat' }} />
        <Stack.Screen name="chats/media" options={{ title: 'Fotos del chat' }} />
        <Stack.Screen
          name="onboarding"
          options={{ title: 'Permisos', headerShown: false, gestureEnabled: false }}
        />
      </Stack>
      {onMap ? null : <OfflineBanner />}
      {onMap ? null : <UpdateBanner />}
      {onMap ? null : <ApkUpdateBanner />}
      <UpdateReadySheet />
      <WhatsNewSheet />
      <NtfySetupSheet />
      <FamilyGate />
      <LegalUpdateGate userId={userId} />
    </View>
  );
}

const styles = StyleSheet.create({ root: { flex: 1 } });

/** A screen that throws shows a retry screen instead of closing the app (expo-router). */
export const ErrorBoundary = ErrorScreen;
