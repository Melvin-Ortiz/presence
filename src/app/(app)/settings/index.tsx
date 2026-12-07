import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet, Switch, Text, View } from 'react-native';

import { deleteAccount } from '@/features/account/api';
import { signOut } from '@/features/auth/api';
import { toUserMessage } from '@/lib/errors';
import { chosenMode, saveChosenMode } from '@/location/modes';
import { refreshSharingOptions } from '@/location/service';
import { Body, Button, ErrorText, Screen } from '@/ui/components';
import { colors, spacing } from '@/ui/theme';

export default function Settings() {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [saver, setSaver] = useState(() => chosenMode() === 'saver');

  function onToggleSaver(on: boolean) {
    setSaver(on);
    saveChosenMode(on ? 'saver' : 'normal');
    void refreshSharingOptions();
  }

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
      <View style={styles.row}>
        <View style={styles.rowText}>
          <Text style={styles.rowTitle}>Ahorro de batería</Text>
          <Body muted>
            Envía tu ubicación cada 5 minutos en vez de cada minuto. Se activa solo con menos de 15
            % de batería si no estás cargando.
          </Body>
        </View>
        <Switch
          value={saver}
          onValueChange={onToggleSaver}
          accessibilityLabel="Ahorro de batería"
          trackColor={{ true: colors.primary }}
        />
      </View>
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

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: 12,
    backgroundColor: colors.surface,
  },
  rowText: { flex: 1, gap: spacing.xs },
  rowTitle: { fontSize: 17, fontWeight: '600', color: colors.text },
});
