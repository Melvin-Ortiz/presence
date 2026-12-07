import { router } from 'expo-router';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import Constants from 'expo-constants';
import { ActivityIndicator, Alert, StyleSheet, View } from 'react-native';

import { deleteAccount } from '@/features/account/api';
import { signOut } from '@/features/auth/api';
import { useUserId } from '@/features/auth/session';
import { fetchProfile } from '@/features/profile/api';
import { toUserMessage } from '@/lib/errors';
import { queryKeys } from '@/lib/query';
import { chosenMode, saveChosenMode } from '@/location/modes';
import { pauseLabel } from '@/location/pause';
import { refreshSharingOptions } from '@/location/service';
import {
  Avatar,
  Card,
  Divider,
  ErrorText,
  Icon,
  ListRow,
  Screen,
  Section,
  SwitchRow,
  Text,
} from '@/ui/components';
import { spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

export default function Settings() {
  const t = useTheme();
  const userId = useUserId();
  const profile = useQuery({
    queryKey: queryKeys.profile(userId),
    queryFn: () => fetchProfile(userId),
  });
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

  const name = profile.data?.display_name ?? '';
  const paused = pauseLabel(profile.data?.sharing_paused_until);

  return (
    <Screen>
      <Card onPress={() => router.push('/settings/profile')} accessibilityLabel="Editar perfil">
        <View style={styles.profile}>
          <Avatar
            name={name || '?'}
            url={profile.data?.avatar_url ?? null}
            color={profile.data?.color ?? t.colors.primary}
            size={60}
            ring
          />
          <View style={styles.flex}>
            <Text variant="heading" numberOfLines={1}>
              {name || 'Tu perfil'}
            </Text>
            <Text variant="caption" tone="muted">
              Nombre, foto y color en el mapa
            </Text>
          </View>
          <Icon name="chevron-forward" color={t.colors.subtle} />
        </View>
      </Card>

      <Section title="Ubicación">
        <ListRow
          title="Pausa"
          subtitle={paused ?? 'Compartiendo con tus círculos'}
          icon={paused ? 'pause-circle-outline' : 'radio-outline'}
          iconColor={paused ? t.colors.warn : t.colors.ok}
          onPress={() => router.push('/pause')}
        />
        <Divider inset={60} />
        <SwitchRow
          title="Ahorro de batería"
          subtitle="Cada 2 minutos en vez de cada 15 segundos. Se activa solo con menos del 15 % de batería si no estás cargando."
          icon="battery-half-outline"
          value={saver}
          onValueChange={onToggleSaver}
        />
        <Divider inset={60} />
        <ListRow
          title="Estado de permisos"
          icon="shield-checkmark-outline"
          onPress={() => router.push('/settings/permissions')}
        />
      </Section>

      <Section title="Comunidad">
        <ListRow
          title="Mis círculos"
          icon="people-outline"
          onPress={() => router.push('/circles')}
        />
        <Divider inset={60} />
        <ListRow
          title="Avisos de mensajes"
          subtitle="Con la app gratuita ntfy"
          icon="notifications-outline"
          onPress={() => router.push('/settings/notifications')}
        />
      </Section>

      <Section title="Cuenta" footer="Eliminar tu cuenta borra todos tus datos de Presence.">
        <ListRow title="Cerrar sesión" icon="log-out-outline" onPress={onSignOut} />
        <Divider inset={60} />
        <ListRow
          title="Eliminar cuenta"
          icon="trash-outline"
          destructive
          chevron={false}
          right={busy ? <ActivityIndicator color={t.colors.danger} /> : undefined}
          onPress={busy ? undefined : onDelete}
        />
      </Section>
      <ErrorText>{error}</ErrorText>
      <Text variant="caption" tone="subtle" align="center">
        Presence {Constants.expoConfig?.version ?? ''}
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  profile: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
});
