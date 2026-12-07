import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';

import { useUserId } from '@/features/auth/session';
import { fetchProfile } from '@/features/profile/api';
import { toUserMessage } from '@/lib/errors';
import { queryKeys } from '@/lib/query';
import { pauseSharing, resumeSharing } from '@/location/lifecycle';
import { PAUSE_OPTIONS, pauseLabel, type PauseOption } from '@/location/pause';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import {
  Button,
  Divider,
  ErrorText,
  Icon,
  ListRow,
  Loading,
  Screen,
  Section,
  Text,
  type IconName,
} from '@/ui/components';
import { spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

export default function PauseScreen() {
  const userId = useUserId();
  const t = useTheme();
  const queryClient = useQueryClient();
  const profile = useQuery({
    queryKey: queryKeys.profile(userId),
    queryFn: () => fetchProfile(userId),
  });
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (profile.isPending) return <Loading />;
  const label = pauseLabel(profile.data?.sharing_paused_until);

  async function run(key: string, action: () => Promise<unknown>) {
    setBusy(key);
    setError(null);
    try {
      await action();
      await queryClient.invalidateQueries({ queryKey: queryKeys.profile(userId) });
      await queryClient.invalidateQueries({ queryKey: ['map-members'] });
      router.back();
    } catch (e) {
      setError(toUserMessage(e));
    } finally {
      setBusy(null);
    }
  }

  const icons: Record<PauseOption, IconName> = {
    '1h': 'time-outline',
    '8h': 'moon-outline',
    tomorrow: 'sunny-outline',
    indefinite: 'infinite-outline',
  };

  return (
    <Screen>
      <View style={styles.header}>
        <View
          style={[styles.status, { backgroundColor: label ? t.colors.warnSoft : t.colors.okSoft }]}
        >
          <Icon
            name={label ? 'pause' : 'radio-outline'}
            size={34}
            color={label ? t.colors.warn : t.colors.ok}
          />
        </View>
        <Text variant="title" align="center" accessibilityRole="header">
          {label ?? 'Estás compartiendo tu ubicación'}
        </Text>
        <Text tone="muted" align="center">
          En pausa, tu círculo ve “En pausa” en lugar de tu ubicación, y Presence no guarda ni envía
          dónde estás.
        </Text>
      </View>
      <ErrorText>{error}</ErrorText>
      {label ? (
        <Button
          label="Reanudar ahora"
          icon="play"
          onPress={() => run('resume', () => resumeSharing(userId))}
          loading={busy === 'resume'}
        />
      ) : null}
      <Section title="Pausar durante">
        {PAUSE_OPTIONS.map((o, i) => (
          <View key={o.id}>
            {i > 0 ? <Divider inset={60} /> : null}
            <ListRow
              title={o.label}
              icon={icons[o.id]}
              right={busy === o.id ? <ActivityIndicator color={t.colors.primary} /> : undefined}
              onPress={
                busy === null ? () => run(o.id, () => pauseSharing(userId, o.id)) : undefined
              }
            />
          </View>
        ))}
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.md },
  status: {
    width: 76,
    height: 76,
    borderRadius: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
