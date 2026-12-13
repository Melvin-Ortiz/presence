import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useUserId } from '@/features/auth/session';
import { CustomPauseSheet } from '@/features/pause/CustomPauseSheet';
import {
  PauseOptionCard,
  PauseScheduleRow,
  PauseSkeleton,
  PauseStatusCard,
  PrivacyNotice,
  SectionHeader,
} from '@/features/pause/PauseParts';
import { fetchProfile } from '@/features/profile/api';
import { toUserMessage } from '@/lib/errors';
import { useOnline } from '@/lib/network';
import { queryKeys } from '@/lib/query';
import { pauseSharing, resumeSharing, type PauseResult } from '@/location/lifecycle';
import {
  formatPauseEnd,
  isPaused,
  PAUSE_OPTIONS,
  pauseEndHint,
  pauseUntil,
  remainingLabel,
  type PauseOption,
} from '@/location/pause';
import { reminderEnabled, setReminderEnabled } from '@/location/pause-reminder';
import { ActionSheet } from '@/ui/ActionSheet';
import { Button, Icon, SwitchRow, Text, type IconName } from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { radius, spacing } from '@/ui/theme';
import { makeStyles, useTheme } from '@/ui/ThemeProvider';
import { track } from '@/lib/telemetry';

const ICONS: Record<PauseOption, IconName> = {
  '1h': 'time-outline',
  '8h': 'moon-outline',
  tomorrow: 'sunny-outline',
  indefinite: 'infinite-outline',
};

type Choice = PauseOption | 'custom';
type Pending = { kind: 'pause'; choice: Choice } | { kind: 'resume' };

/** Re-renders every 30 s so the countdown and the option subtitles stay current. */
function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(id);
  }, []);
  return now;
}

export default function PauseScreen() {
  const userId = useUserId();
  const t = useTheme();
  const s = useStyles();
  const online = useOnline();
  const now = useNow();
  const queryClient = useQueryClient();
  const profile = useQuery({
    queryKey: queryKeys.profile(userId),
    queryFn: () => fetchProfile(userId),
  });

  const [choice, setChoice] = useState<Choice | null>(null);
  const [customEnd, setCustomEnd] = useState<Date | null>(null);
  const [picker, setPicker] = useState(false);
  const [confirm, setConfirm] = useState<Pending | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ message: string; retry: Pending } | null>(null);
  const [remind, setRemind] = useState(reminderEnabled);

  if (profile.isPending) {
    return (
      <SafeAreaView style={s.root} edges={['bottom', 'left', 'right']}>
        <PauseSkeleton />
      </SafeAreaView>
    );
  }

  const until = profile.data?.sharing_paused_until ?? null;
  const paused = isPaused(until, now);
  const countdown = remainingLabel(until, now);

  /** End of the pause the current selection would set, as stored ('infinity' or ISO). */
  const endFor = (c: Choice): string =>
    c === 'custom' ? (customEnd?.toISOString() ?? '') : pauseUntil(c, now);

  const selectedEnd = choice ? endFor(choice) : null;

  async function run(action: Pending) {
    setBusy(true);
    setError(null);
    try {
      let result: PauseResult;
      if (action.kind === 'resume') {
        result = await resumeSharing(userId);
      } else {
        const c = action.choice;
        result = await pauseSharing(
          userId,
          c === 'custom' ? { until: customEnd ?? new Date() } : c,
        );
      }
      // The screen and the map reflect the change at once, even when it is queued offline.
      queryClient.setQueryData(queryKeys.profile(userId), (old: typeof profile.data) =>
        old ? { ...old, sharing_paused_until: result.until } : old,
      );
      haptics.success();
      track(action.kind === 'resume' ? 'location_sharing_started' : 'location_sharing_paused', {});
      if (!result.queued) {
        await queryClient.invalidateQueries({ queryKey: queryKeys.profile(userId) });
        await queryClient.invalidateQueries({ queryKey: ['map-members'] });
      }
      router.back();
    } catch (e) {
      haptics.warning();
      setError({ message: toUserMessage(e), retry: action });
    } finally {
      setBusy(false);
    }
  }

  const primary: { label: string; icon: IconName; action: Pending | null } = choice
    ? {
        label: paused ? 'Cambiar pausa' : 'Activar pausa',
        icon: 'pause',
        action: { kind: 'pause', choice },
      }
    : paused
      ? { label: 'Reanudar ubicación', icon: 'play', action: { kind: 'resume' } }
      : { label: 'Activar pausa', icon: 'pause', action: null };

  const statusTitle = paused ? 'Ubicación en pausa' : 'Compartiendo ubicación';
  const statusBody = paused
    ? until === 'infinity'
      ? 'Tus círculos te ven “En pausa” hasta que la reanudes.'
      : `Tus círculos te ven “En pausa”. Se reanuda ${formatPauseEnd(until as string, now).toLowerCase()}.`
    : 'Tus círculos te ven en el mapa.';

  return (
    <SafeAreaView style={s.root} edges={['bottom', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.content}>
        {!online ? (
          <Animated.View entering={FadeIn} exiting={FadeOut} style={s.offline}>
            <Icon name="cloud-offline-outline" size={18} color={t.colors.warn} />
            <Text variant="caption" color={t.colors.warn} style={styles.flex}>
              Sin conexión. La pausa se aplicará cuando vuelvas a conectarte.
            </Text>
          </Animated.View>
        ) : null}

        <PauseStatusCard
          paused={paused}
          title={statusTitle}
          body={statusBody}
          countdown={countdown}
        />

        {error ? (
          <Animated.View entering={FadeIn} style={s.error} accessibilityLiveRegion="assertive">
            <Icon name="alert-circle-outline" size={20} color={t.colors.danger} />
            <View style={styles.flex}>
              <Text variant="bodyStrong" color={t.colors.danger}>
                No pudimos actualizar tu ubicación
              </Text>
              <Text variant="caption" tone="muted">
                {error.message}
              </Text>
            </View>
            <Button
              label="Reintentar"
              size="sm"
              variant="secondary"
              fullWidth={false}
              onPress={() => void run(error.retry)}
            />
          </Animated.View>
        ) : null}

        <SectionHeader
          icon="hourglass-outline"
          title={paused ? 'Cambiar la pausa' : 'Opciones de pausa'}
        />
        <View style={styles.grid} accessibilityRole="radiogroup">
          {PAUSE_OPTIONS.map((o) => (
            <PauseOptionCard
              key={o.id}
              icon={ICONS[o.id]}
              title={o.short}
              subtitle={pauseEndHint(o.id, now)}
              selected={choice === o.id}
              disabled={busy}
              onPress={() => setChoice((c) => (c === o.id ? null : o.id))}
            />
          ))}
        </View>
        <PauseScheduleRow
          value={customEnd ? formatPauseEnd(customEnd.toISOString(), now) : null}
          selected={choice === 'custom'}
          disabled={busy}
          onPress={() => setPicker(true)}
        />

        {selectedEnd && selectedEnd !== 'infinity' ? (
          <Animated.View entering={FadeIn.duration(180)} exiting={FadeOut.duration(180)}>
            <SwitchRow
              title="Avisarme antes de reanudar"
              subtitle="Una notificación 15 minutos antes de que termine la pausa."
              icon="notifications-outline"
              value={remind}
              onValueChange={(v) => {
                setRemind(v);
                setReminderEnabled(v);
              }}
            />
          </Animated.View>
        ) : null}

        <PrivacyNotice />
      </ScrollView>

      <View style={s.footer}>
        <Button
          label={primary.label}
          icon={primary.icon}
          pill
          loading={busy}
          disabled={primary.action == null}
          onPress={() => primary.action && setConfirm(primary.action)}
        />
        {!choice && !paused ? (
          <Text variant="caption" tone="subtle" align="center">
            Elige cuánto tiempo pausar.
          </Text>
        ) : null}
      </View>

      <CustomPauseSheet
        visible={picker}
        initial={customEnd}
        onClose={() => setPicker(false)}
        onConfirm={(end) => {
          setCustomEnd(end);
          setChoice('custom');
          setPicker(false);
          haptics.tap();
        }}
      />

      <ActionSheet
        visible={confirm != null}
        onClose={() => setConfirm(null)}
        header={
          confirm ? (
            <ConfirmHeader
              pending={confirm}
              end={confirm.kind === 'pause' ? endFor(confirm.choice) : null}
            />
          ) : null
        }
        actions={
          confirm
            ? [
                {
                  id: 'go',
                  label: confirm.kind === 'resume' ? 'Reanudar ahora' : 'Sí, pausar',
                  icon: confirm.kind === 'resume' ? 'play' : 'pause',
                  onPress: () => void run(confirm),
                },
                { id: 'cancel', label: 'Cancelar', icon: 'close', onPress: () => undefined },
              ]
            : []
        }
      />
    </SafeAreaView>
  );
}

function ConfirmHeader({ pending, end }: { pending: Pending; end: string | null }) {
  const s = useStyles();
  let title: string;
  let body: string;
  if (pending.kind === 'resume') {
    title = '¿Reanudar tu ubicación?';
    body = 'Tus círculos volverán a verte en el mapa en tiempo real.';
  } else if (end === 'infinity') {
    title = '¿Pausar sin límite?';
    body = 'Te verán «En pausa» hasta que vuelvas aquí a reanudar.';
  } else {
    title = '¿Pausar tu ubicación?';
    body = `Tus círculos te verán “En pausa” hasta ${formatPauseEnd(end ?? '').toLowerCase()}. Después se reanuda sola.`;
  }
  return (
    <View style={s.confirm}>
      <Text variant="subheading">{title}</Text>
      <Text variant="body" tone="muted">
        {body}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: spacing.md, gap: 12, paddingBottom: spacing.lg },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
});

const useStyles = makeStyles((t) => ({
  root: { flex: 1, backgroundColor: t.colors.background },
  footer: {
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm + 4,
    paddingBottom: spacing.sm + 4,
    backgroundColor: t.colors.background,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: t.colors.border,
  },
  offline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.sm + 4,
    borderRadius: radius.md,
    backgroundColor: t.colors.warnSoft,
  },
  error: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.sm + 4,
    borderRadius: radius.lg,
    backgroundColor: t.colors.dangerSoft,
  },
  confirm: {
    gap: 4,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
  },
}));
