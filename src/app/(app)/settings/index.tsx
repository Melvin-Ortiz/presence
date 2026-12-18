import { useQuery } from '@tanstack/react-query';
import Constants from 'expo-constants';
import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { deleteAccount } from '@/features/account/api';
import { CopyrightFooter } from '@/legal/CopyrightFooter';
import { currentEmail, signOut } from '@/features/auth/api';
import { useUserId } from '@/features/auth/session';
import { amIAdmin, metricsKeys } from '@/features/metrics/api';
import { amIModerator, fetchRestriction, modKeys } from '@/features/moderation/api';
import { restrictionState, restrictionText } from '@/features/moderation/model';
import { pushSupported } from '@/features/notifications/push';
import { fetchProfile } from '@/features/profile/api';
import {
  ProfileHeroCard,
  RowDivider,
  SettingsCard,
  SettingsRow,
  SettingsSection,
  SettingsSwitchRow,
  ThemeSelector,
} from '@/features/settings/components';
import { permissionSummary, saverDescription } from '@/features/settings/presentation';
import { toUserMessage } from '@/lib/errors';
import { queryKeys } from '@/lib/query';
import { chosenMode, saveChosenMode } from '@/location/modes';
import { isPaused, pauseLabel } from '@/location/pause';
import { refreshSharingOptions } from '@/location/service';
import { currentPlatform } from '@/permissions/system';
import { usePermissions } from '@/permissions/use-permissions';
import { Button, ErrorText, Text } from '@/ui/components';
import { hapticsEnabled, setHapticsEnabled } from '@/ui/haptics';
import { spacing } from '@/ui/theme';
import { useIdentityHeaderOptions } from '@/ui/IdentityHeader';
import { useTheme, useThemePreference } from '@/ui/ThemeProvider';

const THEME_OPTIONS = [
  { value: 'system', label: 'Sistema', icon: 'contrast-outline' },
  { value: 'light', label: 'Claro', icon: 'sunny-outline' },
  { value: 'dark', label: 'Oscuro', icon: 'moon-outline' },
] as const;

export default function Settings() {
  const t = useTheme();
  const userId = useUserId();
  const profile = useQuery({
    queryKey: queryKeys.profile(userId),
    queryFn: () => fetchProfile(userId),
  });
  const email = useQuery({ queryKey: ['my-email', userId], queryFn: currentEmail });
  const moderator = useQuery({ queryKey: modKeys.isModerator, queryFn: amIModerator });
  const admin = useQuery({ queryKey: metricsKeys.admin, queryFn: amIAdmin });
  const restriction = useQuery({ queryKey: modKeys.restriction, queryFn: fetchRestriction });
  const restrictionNote = restrictionText(restrictionState(restriction.data));
  const permissions = usePermissions();
  const headerOptions = useIdentityHeaderOptions();
  const { preference, setPreference } = useThemePreference();
  const [vibrate, setVibrate] = useState(hapticsEnabled);
  const [saver, setSaver] = useState(() => chosenMode() === 'saver');
  const [savingSaver, setSavingSaver] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  async function onToggleSaver(on: boolean) {
    if (savingSaver) return;
    setSaver(on);
    setSavingSaver(true);
    setError(null);
    saveChosenMode(on ? 'saver' : 'normal');
    try {
      await refreshSharingOptions();
    } catch (e) {
      // The location task did not take the new mode: go back to what is really running.
      saveChosenMode(on ? 'normal' : 'saver');
      setSaver(!on);
      setError(toUserMessage(e));
    } finally {
      setSavingSaver(false);
    }
  }

  async function onSignOut() {
    setSigningOut(true);
    setError(null);
    try {
      await signOut();
    } catch (e) {
      setError(toUserMessage(e));
      setSigningOut(false);
    }
  }

  function onDelete() {
    Alert.alert(
      '¿Eliminar cuenta?',
      'Se borran tu perfil, ubicaciones y mensajes. Tus círculos siguen para los demás. No se puede deshacer.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar cuenta',
          style: 'destructive',
          onPress: async () => {
            setDeleting(true);
            setError(null);
            try {
              await deleteAccount();
            } catch (e) {
              setError(toUserMessage(e));
            } finally {
              setDeleting(false);
            }
          },
        },
      ],
    );
  }

  const p = profile.data;
  const paused = isPaused(p?.sharing_paused_until);
  const pauseText = pauseLabel(p?.sharing_paused_until);
  const sharingText = pauseText ?? 'En vivo';
  const perms = permissionSummary(currentPlatform, permissions.data);
  const permsColor =
    perms.tone === 'ok' ? t.colors.ok : perms.tone === 'warn' ? t.colors.warn : undefined;
  const version = Constants.expoConfig?.version;

  return (
    <SafeAreaView
      edges={['bottom', 'left', 'right']}
      style={[styles.flex, { backgroundColor: t.colors.background }]}
    >
      <Stack.Screen options={headerOptions} />
      <ScrollView contentContainerStyle={styles.content}>
        {profile.error ? (
          <View style={styles.retry}>
            <ErrorText>{toUserMessage(profile.error)}</ErrorText>
            <Button
              label="Reintentar"
              icon="refresh"
              variant="secondary"
              onPress={() => void profile.refetch()}
            />
          </View>
        ) : (
          <ProfileHeroCard
            loading={profile.isPending}
            name={p?.display_name || 'Tu perfil'}
            statusText={p?.status_text || null}
            sharing={!paused}
            sharingLabel={sharingText}
            bleed={spacing.md + 2}
            avatar={{
              url: p?.avatar_url ?? null,
              emoji: p?.avatar_emoji,
              color: p?.color ?? t.colors.primary,
              status: paused ? 'off' : 'live',
            }}
            onPress={() => router.push('/settings/profile')}
          />
        )}

        <SettingsSection title="Ubicación" icon="location-outline">
          <SettingsCard>
            <SettingsRow
              icon="hourglass-outline"
              iconColor={paused ? t.colors.warn : undefined}
              title="Pausa"
              subtitle={pauseText ?? 'Compartiendo con tus círculos'}
              hint="Pausar o reanudar la ubicación"
              onPress={() => router.push('/pause')}
            />
            <RowDivider />
            <SettingsSwitchRow
              icon="battery-half-outline"
              title="Ahorro de batería"
              subtitle={saverDescription()}
              value={saver}
              disabled={savingSaver}
              onValueChange={(on) => void onToggleSaver(on)}
            />
            <RowDivider />
            <SettingsRow
              icon="medkit-outline"
              title="Seguridad"
              subtitle="Detectar choques y avisar si te quedas quieto"
              onPress={() => router.push('/settings/safety')}
            />
            <RowDivider />
            <SettingsRow
              icon="checkmark-circle-outline"
              title="Estado de permisos"
              subtitle={perms.label}
              subtitleColor={permsColor}
              onPress={() => router.push('/settings/permissions')}
            />
          </SettingsCard>
        </SettingsSection>

        <SettingsSection title="Comunidad" icon="people-circle-outline">
          <SettingsCard>
            <SettingsRow
              icon="people-outline"
              title="Mis círculos"
              subtitle="Círculos y miembros"
              onPress={() => router.push('/circles')}
            />
            <RowDivider />
            <SettingsRow
              icon="heart-outline"
              title="Amigos"
              subtitle="Amigos y solicitudes"
              onPress={() => router.push('/friends')}
            />
            <RowDivider />
            <SettingsRow
              icon="lock-closed-outline"
              title="Privacidad social"
              subtitle="Solicitudes, presencia y bloqueos"
              onPress={() => router.push('/settings/social')}
            />
            <RowDivider />
            <SettingsRow
              icon="notifications-outline"
              title="Avisos de mensajes"
              subtitle={pushSupported() ? 'Avisos en tu teléfono' : 'Avisos por ntfy'}
              onPress={() => router.push('/settings/notifications')}
            />
            <RowDivider />
            <SettingsRow
              icon="shield-half-outline"
              title="Avisos y reportes"
              subtitle={restrictionNote ?? 'Tu cuenta y lo que reportaste'}
              subtitleColor={restrictionNote ? t.colors.danger : undefined}
              onPress={() => router.push('/settings/notices')}
            />
            {moderator.data ? (
              <>
                <RowDivider />
                <SettingsRow
                  icon="flag-outline"
                  title="Moderación"
                  subtitle="Reportes y apelaciones"
                  onPress={() => router.push('/admin')}
                />
                <RowDivider />
                <SettingsRow
                  icon="headset-outline"
                  title="Soporte"
                  subtitle="Consultas de las personas"
                  onPress={() => router.push('/admin/support')}
                />
              </>
            ) : null}
            {admin.data ? (
              <>
                <RowDivider />
                <SettingsRow
                  icon="stats-chart-outline"
                  title="Métricas"
                  subtitle="Uso, retención y errores"
                  onPress={() => router.push('/admin/metrics')}
                />
                <RowDivider />
                <SettingsRow
                  icon="people-outline"
                  title="Cuentas"
                  subtitle="Quién está registrado"
                  onPress={() => router.push('/admin/users')}
                />
              </>
            ) : null}
          </SettingsCard>
        </SettingsSection>

        <SettingsSection title="Apariencia" icon="color-palette-outline">
          <SettingsCard>
            <View style={styles.theme}>
              <ThemeSelector options={THEME_OPTIONS} value={preference} onChange={setPreference} />
            </View>
            <RowDivider />
            <SettingsSwitchRow
              icon="phone-portrait-outline"
              title="Vibración al tocar"
              value={vibrate}
              onValueChange={(on) => {
                setHapticsEnabled(on);
                setVibrate(on);
              }}
            />
          </SettingsCard>
        </SettingsSection>

        <SettingsSection title="Cuenta" icon="person-outline">
          <SettingsCard>
            {email.error ? (
              <SettingsRow
                icon="mail-outline"
                title="Correo electrónico"
                subtitle="No se pudo cargar. Toca para reintentar."
                onPress={() => void email.refetch()}
              />
            ) : (
              <SettingsRow
                icon="mail-outline"
                title="Correo electrónico"
                subtitle={email.data ?? 'Cargando…'}
              />
            )}
            <RowDivider />
            <SettingsRow
              icon="key-outline"
              title="Cambiar contraseña"
              onPress={() => router.push('/settings/password')}
            />
            <RowDivider />
            <SettingsRow
              icon="log-out-outline"
              title="Cerrar sesión"
              right={signingOut ? <ActivityIndicator color={t.colors.primary} /> : undefined}
              onPress={signingOut ? undefined : () => void onSignOut()}
            />
          </SettingsCard>
          <SettingsCard>
            <SettingsRow
              icon="trash-outline"
              tone="danger"
              title="Eliminar cuenta"
              hint="Pide confirmación antes de borrar nada"
              right={deleting ? <ActivityIndicator color={t.colors.danger} /> : undefined}
              onPress={deleting ? undefined : onDelete}
            />
          </SettingsCard>
          <Text variant="caption" tone="muted" style={styles.footer}>
            Borra todos tus datos de Presence.
          </Text>
          <ErrorText>{error}</ErrorText>
        </SettingsSection>

        <SettingsSection title="Privacidad y legal" icon="folder-open-outline">
          <SettingsCard>
            <SettingsRow
              icon="shield-checkmark-outline"
              title="Privacidad y datos"
              subtitle="Descarga tus datos"
              onPress={() => router.push('/settings/privacy')}
            />
            <RowDivider />
            <SettingsRow
              icon="document-text-outline"
              title="Documentos legales"
              subtitle="Términos, privacidad y más"
              onPress={() => router.push('/legal')}
            />
          </SettingsCard>
        </SettingsSection>

        <SettingsSection title="Acerca de" icon="information-circle-outline">
          <SettingsCard>
            <SettingsRow
              icon="cube-outline"
              title="Acerca de Presence"
              subtitle={version ? `Versión ${version}` : undefined}
              onPress={() => router.push('/settings/about')}
            />
          </SettingsCard>
        </SettingsSection>

        <CopyrightFooter />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: {
    paddingHorizontal: spacing.md + 2,
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
    gap: spacing.lg + 4,
  },
  retry: { gap: spacing.sm },
  theme: { padding: spacing.sm + 4 },
  footer: { paddingHorizontal: 2, marginTop: -2 },
});
