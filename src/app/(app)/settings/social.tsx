import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Stack, router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useUserId } from '@/features/auth/session';
import { fetchPrivacySettings, friendKeys, updatePrivacySettings } from '@/features/friends/api';
import { useBlocked } from '@/features/friends/hooks';
import {
  DEFAULT_PRIVACY,
  discoverBlockedReason,
  MESSAGE_POLICY_OPTIONS,
  messagePolicyHint,
  PROFILE_VISIBILITY_OPTIONS,
  profileVisibilityHint,
  REQUEST_POLICY_OPTIONS,
  requestPolicyHint,
  type PrivacySettings,
} from '@/features/friends/model';
import {
  RowDivider,
  SettingsCard,
  SettingsRow,
  SettingsSection,
  SettingsSwitchRow,
} from '@/features/settings/components';
import { birthYearKey, fetchBirthYear } from '@/features/profile/api';
import { ageGroup } from '@/features/profile/handle';
import { toUserMessage } from '@/lib/errors';
import { ErrorState, ErrorText, Screen, Segmented, Skeleton, Text } from '@/ui/components';
import { HeaderArt, IdentityHeader, useIdentityHeaderOptions } from '@/ui/IdentityHeader';
import { spacing } from '@/ui/theme';

/** Who can reach me: friend requests, presence and the people I blocked. */
export default function SocialPrivacy() {
  const me = useUserId();
  const headerOptions = useIdentityHeaderOptions();
  const queryClient = useQueryClient();
  const settings = useQuery({ queryKey: friendKeys.privacy, queryFn: fetchPrivacySettings });
  const blocked = useBlocked();
  const profile = useQuery({ queryKey: birthYearKey(me), queryFn: () => fetchBirthYear(me) });
  const [error, setError] = useState<string | null>(null);

  const s = settings.data ?? DEFAULT_PRIVACY;

  async function save(changes: Partial<PrivacySettings>) {
    setError(null);
    const previous = settings.data;
    queryClient.setQueryData<PrivacySettings>(friendKeys.privacy, { ...s, ...changes });
    try {
      await updatePrivacySettings(me, changes);
      void queryClient.invalidateQueries({ queryKey: friendKeys.friends });
    } catch (e) {
      queryClient.setQueryData(friendKeys.privacy, previous);
      setError(toUserMessage(e));
    }
  }

  const discoverReason = discoverBlockedReason(ageGroup(profile.data), s.profile_visibility);
  const blockedCount = blocked.data?.length ?? 0;

  return (
    <Screen>
      <Stack.Screen options={{ title: '', ...headerOptions }} />
      <IdentityHeader
        art={<HeaderArt name="headerPrivacy" />}
        bleed={spacing.lg}
        style={styles.header}
      >
        <View style={styles.heroText}>
          <Text variant="title" accessibilityRole="header">
            Privacidad social
          </Text>
          <Text tone="muted">Tú decides quién te escribe.</Text>
        </View>
      </IdentityHeader>

      {settings.error && !settings.data ? (
        <ErrorState error={settings.error} onRetry={() => settings.refetch()} />
      ) : (
        <>
          <SettingsSection title="Tu perfil" icon="person-circle-outline">
            <SettingsCard>
              <View style={styles.block}>
                <Text variant="bodyStrong">Quién ve tu perfil</Text>
                {settings.isPending ? (
                  <Skeleton width="100%" height={40} rounded={12} />
                ) : (
                  <Segmented
                    label="Quién ve tu perfil"
                    value={s.profile_visibility}
                    onChange={(v) =>
                      void save(
                        v === 'private'
                          ? { profile_visibility: v, discoverable: false }
                          : { profile_visibility: v },
                      )
                    }
                    options={PROFILE_VISIBILITY_OPTIONS}
                  />
                )}
                <Text variant="caption" tone="muted">
                  {profileVisibilityHint(s.profile_visibility)}
                </Text>
              </View>
              <RowDivider />
              <SettingsSwitchRow
                icon="search-outline"
                title="Aparecer en búsquedas"
                subtitle={
                  s.discoverable || !discoverReason
                    ? 'Por tu nombre o tu @usuario.'
                    : discoverReason
                }
                value={s.discoverable}
                disabled={
                  settings.isPending || profile.isPending || (!s.discoverable && !!discoverReason)
                }
                onValueChange={(on) => void save({ discoverable: on })}
              />
            </SettingsCard>
          </SettingsSection>

          <SettingsSection title="Solicitudes de amistad" icon="person-add-outline">
            <SettingsCard>
              <View style={styles.block}>
                <Text variant="bodyStrong">Quién puede enviarte solicitudes</Text>
                {settings.isPending ? (
                  <Skeleton width="100%" height={40} rounded={12} />
                ) : (
                  <Segmented
                    label="Quién puede enviarte solicitudes"
                    value={s.request_policy}
                    onChange={(v) => void save({ request_policy: v })}
                    options={REQUEST_POLICY_OPTIONS}
                  />
                )}
                <Text variant="caption" tone="muted">
                  {requestPolicyHint(s.request_policy)}
                </Text>
              </View>
            </SettingsCard>
          </SettingsSection>

          <SettingsSection title="Mensajes privados" icon="chatbubble-ellipses-outline">
            <SettingsCard>
              <View style={styles.block}>
                <Text variant="bodyStrong">Quién puede escribirte</Text>
                {settings.isPending ? (
                  <Skeleton width="100%" height={40} rounded={12} />
                ) : (
                  <Segmented
                    label="Quién puede escribirte"
                    value={s.message_policy}
                    onChange={(v) => void save({ message_policy: v })}
                    options={MESSAGE_POLICY_OPTIONS}
                  />
                )}
                <Text variant="caption" tone="muted">
                  {messagePolicyHint(s.message_policy)}
                </Text>
              </View>
            </SettingsCard>
          </SettingsSection>

          <SettingsSection title="Presencia" icon="pulse-outline">
            <SettingsCard>
              <SettingsSwitchRow
                icon="eye-outline"
                title="Mostrar si estoy en línea"
                subtitle="Si lo ocultas, tampoco verás la de otros."
                value={s.show_presence}
                disabled={settings.isPending}
                onValueChange={(on) => void save({ show_presence: on })}
              />
              <RowDivider />
              <SettingsSwitchRow
                icon="navigate-circle-outline"
                title="Permitir que me sigan"
                subtitle="Tu círculo puede trazar una ruta hacia ti."
                value={s.allow_follow}
                disabled={settings.isPending}
                onValueChange={(on) => void save({ allow_follow: on })}
              />
            </SettingsCard>
          </SettingsSection>

          <SettingsSection title="Bloqueos" icon="ban-outline">
            <SettingsCard>
              <SettingsRow
                icon="ban-outline"
                title="Personas bloqueadas"
                subtitle={
                  blocked.isPending
                    ? 'Cargando…'
                    : blockedCount === 0
                      ? 'No has bloqueado a nadie'
                      : blockedCount === 1
                        ? '1 persona'
                        : `${blockedCount} personas`
                }
                onPress={() => router.push('/settings/blocked')}
              />
              <RowDivider />
              <SettingsRow
                icon="information-circle-outline"
                title="Qué hace un bloqueo"
                subtitle="No te escribe, no te ve, no te busca. No se le avisa."
              />
            </SettingsCard>
          </SettingsSection>
        </>
      )}
      <ErrorText>{error}</ErrorText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { marginTop: -spacing.lg },
  heroText: { gap: spacing.xs, maxWidth: '58%' },
  block: { padding: spacing.md, gap: spacing.sm },
});
