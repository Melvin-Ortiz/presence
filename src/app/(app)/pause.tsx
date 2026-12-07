import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { useUserId } from '@/features/auth/session';
import { fetchProfile } from '@/features/profile/api';
import { toUserMessage } from '@/lib/errors';
import { queryKeys } from '@/lib/query';
import { pauseSharing, resumeSharing } from '@/location/lifecycle';
import { PAUSE_OPTIONS, pauseEndHint, pauseLabel, type PauseOption } from '@/location/pause';
import { withAlpha } from '@/ui/color';
import { Button, ErrorText, Icon, Loading, Screen, Text, type IconName } from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { radius, spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

const ICONS: Record<PauseOption, IconName> = {
  '1h': 'time',
  '8h': 'moon',
  tomorrow: 'sunny',
  indefinite: 'infinite',
};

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
  const paused = label != null;
  const tone = paused ? t.colors.warn : t.colors.ok;

  async function run(key: string, action: () => Promise<unknown>) {
    setBusy(key);
    setError(null);
    try {
      await action();
      haptics.success();
      await queryClient.invalidateQueries({ queryKey: queryKeys.profile(userId) });
      await queryClient.invalidateQueries({ queryKey: ['map-members'] });
      router.back();
    } catch (e) {
      setError(toUserMessage(e));
    } finally {
      setBusy(null);
    }
  }

  return (
    <Screen>
      <LinearGradient
        colors={[withAlpha(tone, t.scheme === 'dark' ? 0.26 : 0.16), withAlpha(tone, 0.04)]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.status, { borderColor: withAlpha(tone, 0.35) }]}
        accessible
        accessibilityRole="header"
        accessibilityLabel={label ?? 'Estás compartiendo tu ubicación'}
      >
        <View style={[styles.statusRing, { borderColor: withAlpha(tone, 0.35) }]}>
          <View style={[styles.statusDisc, { backgroundColor: tone, shadowColor: tone }]}>
            <Icon name={paused ? 'pause' : 'radio'} size={30} color="#FFFFFF" />
          </View>
        </View>
        <View style={styles.statusText}>
          <View style={[styles.chip, { backgroundColor: withAlpha(tone, 0.18) }]}>
            <View style={[styles.chipDot, { backgroundColor: tone }]} />
            <Text variant="label" color={tone}>
              {paused ? 'En pausa' : 'En vivo'}
            </Text>
          </View>
          <Text variant="subheading">{label ?? 'Estás compartiendo tu ubicación'}</Text>
          <Text variant="caption" tone="muted">
            {paused
              ? 'Tu círculo ve “En pausa”. Presence no guarda ni envía dónde estás.'
              : 'Tus círculos te ven en el mapa. Elige cuánto tiempo pausar.'}
          </Text>
        </View>
      </LinearGradient>
      <ErrorText>{error}</ErrorText>
      {paused ? (
        <Button
          label="Reanudar ahora"
          icon="play"
          onPress={() => run('resume', () => resumeSharing(userId))}
          loading={busy === 'resume'}
        />
      ) : null}
      <Text variant="overline" tone="subtle" style={styles.overline}>
        {paused ? 'Cambiar la pausa' : 'Pausar durante'}
      </Text>
      <View style={styles.grid}>
        {PAUSE_OPTIONS.map((o) => (
          <Pressable
            key={o.id}
            accessibilityRole="button"
            accessibilityLabel={`Pausar: ${o.label}`}
            accessibilityHint={pauseEndHint(o.id)}
            accessibilityState={{ busy: busy === o.id, disabled: busy !== null }}
            disabled={busy !== null}
            onPress={() => {
              haptics.tap();
              void run(o.id, () => pauseSharing(userId, o.id));
            }}
            style={({ pressed }) => [
              styles.tile,
              { backgroundColor: t.colors.surface, borderColor: t.colors.border },
              t.shadows.md,
              pressed && styles.pressed,
            ]}
          >
            <View style={[styles.tileIcon, { backgroundColor: t.colors.primarySoft }]}>
              {busy === o.id ? (
                <ActivityIndicator color={t.colors.primary} />
              ) : (
                <Icon name={ICONS[o.id]} size={22} color={t.colors.primary} />
              )}
            </View>
            <Text variant="bodyStrong">{o.short}</Text>
            <Text variant="caption" tone="muted">
              {pauseEndHint(o.id)}
            </Text>
          </Pressable>
        ))}
      </View>
      <View style={[styles.note, { backgroundColor: t.colors.surfaceAlt }]}>
        <Icon name="information-circle" size={18} color={t.colors.muted} />
        <Text variant="caption" tone="muted" style={styles.flex}>
          La pausa vale para todos tus círculos. Los chats siguen funcionando y se reanuda sola al
          terminar el tiempo.
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  pressed: { opacity: 0.85, transform: [{ scale: 0.98 }] },
  status: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  statusRing: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusDisc: {
    width: 62,
    height: 62,
    borderRadius: 31,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOpacity: 0.45,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  statusText: { flex: 1, gap: 4, alignItems: 'flex-start' },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  chipDot: { width: 7, height: 7, borderRadius: 4 },
  overline: { marginLeft: spacing.xs, marginTop: spacing.sm },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  tile: {
    flexBasis: '47%',
    flexGrow: 1,
    gap: 4,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
  tileIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  note: {
    flexDirection: 'row',
    gap: spacing.sm,
    padding: spacing.sm + 4,
    borderRadius: radius.md,
    marginTop: spacing.sm,
  },
});
