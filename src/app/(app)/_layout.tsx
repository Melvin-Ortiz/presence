import { Stack } from 'expo-router';

import { useUserId } from '@/features/auth/session';
import { useSharingLifecycle } from '@/location/lifecycle';
import { useSyncPermissionStatus } from '@/permissions/use-permissions';
import { useStackOptions } from '@/ui/navigation';

export default function AppLayout() {
  const userId = useUserId();
  useSyncPermissionStatus(userId);
  useSharingLifecycle(userId);
  const stackOptions = useStackOptions();
  return (
    <Stack screenOptions={stackOptions}>
      <Stack.Screen name="index" options={{ title: 'Mapa', headerShown: false }} />
      <Stack.Screen name="circles/index" options={{ title: 'Mis círculos' }} />
      <Stack.Screen name="pause" options={{ title: 'Pausa', presentation: 'modal' }} />
      <Stack.Screen name="circles/new" options={{ title: 'Nuevo círculo' }} />
      <Stack.Screen name="circles/join" options={{ title: 'Unirme a un círculo' }} />
      <Stack.Screen name="circles/[id]" options={{ title: 'Círculo' }} />
      <Stack.Screen name="settings/index" options={{ title: 'Ajustes' }} />
      <Stack.Screen name="settings/profile" options={{ title: 'Perfil' }} />
      <Stack.Screen name="settings/permissions" options={{ title: 'Estado de permisos' }} />
      <Stack.Screen name="settings/notifications" options={{ title: 'Avisos de mensajes' }} />
      <Stack.Screen name="settings/password" options={{ title: 'Contraseña' }} />
      <Stack.Screen name="settings/about" options={{ title: 'Acerca de' }} />
      <Stack.Screen name="chats/index" options={{ title: 'Chats' }} />
      <Stack.Screen name="chats/[id]" options={{ title: 'Chat' }} />
      <Stack.Screen name="chats/new-group" options={{ title: 'Nuevo grupo' }} />
      <Stack.Screen
        name="onboarding"
        options={{ title: 'Permisos', headerShown: false, gestureEnabled: false }}
      />
    </Stack>
  );
}
