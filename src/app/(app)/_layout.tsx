import { Stack } from 'expo-router';

export default function AppLayout() {
  return (
    <Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal' }}>
      <Stack.Screen name="index" options={{ title: 'Mis círculos' }} />
      <Stack.Screen name="circles/new" options={{ title: 'Nuevo círculo' }} />
      <Stack.Screen name="circles/join" options={{ title: 'Unirme a un círculo' }} />
      <Stack.Screen name="circles/[id]" options={{ title: 'Círculo' }} />
      <Stack.Screen name="settings/index" options={{ title: 'Ajustes' }} />
      <Stack.Screen name="settings/profile" options={{ title: 'Perfil' }} />
    </Stack>
  );
}
