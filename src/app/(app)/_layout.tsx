import { Stack } from 'expo-router';

import { useUserId } from '@/features/auth/session';
import { useSyncPermissionStatus } from '@/permissions/use-permissions';

export default function AppLayout() {
  useSyncPermissionStatus(useUserId());
  return (
    <Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal' }}>
      <Stack.Screen name="index" options={{ title: 'Mis círculos' }} />
      <Stack.Screen name="circles/new" options={{ title: 'Nuevo círculo' }} />
      <Stack.Screen name="circles/join" options={{ title: 'Unirme a un círculo' }} />
      <Stack.Screen name="circles/[id]" options={{ title: 'Círculo' }} />
      <Stack.Screen name="settings/index" options={{ title: 'Ajustes' }} />
      <Stack.Screen name="settings/profile" options={{ title: 'Perfil' }} />
      <Stack.Screen name="settings/permissions" options={{ title: 'Estado de permisos' }} />
      <Stack.Screen
        name="onboarding"
        options={{ title: 'Permisos', headerShown: false, gestureEnabled: false }}
      />
    </Stack>
  );
}
