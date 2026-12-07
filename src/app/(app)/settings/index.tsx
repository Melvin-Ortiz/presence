import { router } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';

import { deleteAccount } from '@/features/account/api';
import { signOut } from '@/features/auth/api';
import { toUserMessage } from '@/lib/errors';
import { Body, Button, ErrorText, Screen } from '@/ui/components';

export default function Settings() {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSignOut() {
    try {
      await signOut();
    } catch (e) {
      setError(toUserMessage(e));
    }
  }

  function onDelete() {
    Alert.alert(
      'Eliminar cuenta',
      'Se borrarán para siempre tu perfil, tus ubicaciones, tus mensajes y tus membresías. Los círculos seguirán existiendo para las demás personas. Esto no se puede deshacer.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            setBusy(true);
            setError(null);
            try {
              await deleteAccount();
            } catch (e) {
              setError(toUserMessage(e));
            } finally {
              setBusy(false);
            }
          },
        },
      ],
    );
  }

  return (
    <Screen>
      <Button label="Perfil" variant="secondary" onPress={() => router.push('/settings/profile')} />
      <Button
        label="Avisos de mensajes (ntfy)"
        variant="secondary"
        onPress={() => router.push('/settings/notifications')}
      />
      <Button
        label="Estado de permisos"
        variant="secondary"
        onPress={() => router.push('/settings/permissions')}
      />
      <Button label="Cerrar sesión" variant="secondary" onPress={onSignOut} />
      <Body muted>Eliminar tu cuenta borra todos tus datos de Presence.</Body>
      <ErrorText>{error}</ErrorText>
      <Button label="Eliminar cuenta" variant="danger" onPress={onDelete} loading={busy} />
    </Screen>
  );
}
