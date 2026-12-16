import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useUserId } from '@/features/auth/session';
import { circlePauseKey, fetchCirclePauses, setCirclePause } from '@/features/pause/api';
import { CustomPauseSheet } from '@/features/pause/CustomPauseSheet';
import {
  PauseOptionCard,
  PauseScheduleRow,
  PauseScopeRow,
  PauseSkeleton,
  PauseStatusCard,
  PrivacyNotice,
  SectionHeader,
} from '@/features/pause/PauseParts';
import { useMyFamily } from '@/features/family/api';
import { FamilyPauseRequest } from '@/features/family/PauseRequest';
import { fetchProfile } from '@/features/profile/api';
import { toUserMessage } from '@/lib/errors';
import { useOnline } from '@/lib/network';
import { queryKeys } from '@/lib/query';
import { pauseSharing, resumeSharing, type PauseResult } from '@/location/lifecycle';
import {
  effectivePause,
  formatPauseEnd,
  isPaused,
  PAUSE_OPTIONS,
  pauseEndHint,
  pauseLabel,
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
/** Where the pause applies: every circle, or one circle by id (D33). */
type Scope = 'all' | string;

/** Re-renders every 30 s so the countdown and the option subtitles stay current. */
function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(id);
  }, []);
  return now;
}

/** A minor in a family circle asks for a pause instead (D37); other circles stay theirs. */
export default function PauseRoute() {
  const family = useMyFamily();
  const userId = useUserId();
  const [others, setOthers] = useState(false);
  const circles = useQuery({
    queryKey: circlePauseKey(userId),
    queryFn: () => fetchCirclePauses(userId),
  });
  const restricted = family.data?.find((m) => m.restricted);
  if (restricted) {
    const hasOthers = (circles.data ?? []).some((c) => c.circle_id !== restricted.circle_id);
    if (!others) {
      return (
        <FamilyPauseRequest
          circleId={restricted.circle_id}
          onOtherCircles={hasOthers ? () => setOthers(true) : undefined}
        />
      );
    }
    return <PauseScreen familyCircleId={restricted.circle_id} />;
  }
  return <PauseScreen />;
}

/** `familyCircleId`: a restricted minor pauses only their other circles, one by one. */
function PauseScreen({ familyCircleId }: { familyCircleId?: string }) {
  const userId = useUserId();
  const t = useTheme();
  const s = useStyles();
  const online = useOnline();
  const now = useNow();
  const queryClient = useQueryClient();
  // Opened from the map: that circle, to resume it if it is the one paused.
  const { circle: fromCircle } = useLocalSearchParams<{ circle?: string }>();
  const profile = useQuery({
    queryKey: queryKeys.profile(userId),
    queryFn: () => fetchProfile(userId),
  });
  const circles = useQuery({
    queryKey: circlePauseKey(userId),
    queryFn: () => fetchCirclePauses(userId),
  });

  const [choice, setChoice] = useState<Choice | null>(null);
  const [customEnd, setCustomEnd] = useState<Date | null>(null);
  const [picker, setPicker] = useState(false);
  const [confirm, setConfirm] = useState<Pending | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ message: string; retry: Pending } | null>(null);
  const [remind, setRemind] = useState(reminderEnabled);
  const [scopeChoice, setScope] = useState<Scope | null>(null);

  if (profile.isPending) {
    return (
      <SafeAreaView style={s.root} edges={['bottom', 'left', 'right']}>
        <PauseSkeleton />
      </SafeAreaView>
    );
  }

  const everyone = profile.data?.sharing_paused_until ?? null;
  const myCircles = (circles.data ?? []).filter((c) => c.circle_id !== familyCircleId);
  const opened = myCircles.find((c) => c.circle_id === fromCircle);
  const scope: Scope =
    scopeChoice ??
    (familyCircleId
      ? (myCircles[0]?.circle_id ?? 'all')
      : opened && !isPaused(everyone, now) && isPaused(opened.until, now)
        ? opened.circle_id
        : 'all');
  const circle = scope === 'all' ? null : (myCircles.find((c) => c.circle_id === scope) ?? null);
  const until = circle ? effectivePause(everyone, circle.until, now) : everyone;
  const paused = isPaused(until, now);
  const countdown = remainingLabel(until, now);
  // Paused for everyone while looking at one circle: resuming that circle would change nothing.
  const coveredByEveryone = circle != null && isPaused(everyone, now);

  /** End of the pause the current selection would set, as stored ('infinity' or ISO). */
  const endFor = (c: Choice): string =>
    c === 'custom' ? (customEnd?.toISOString() ?? '') : pauseUntil(c, now);

  const selectedEnd = choice ? endFor(choice) : null;

  async function run(action: Pending) {
    setBusy(true);
    setError(null);
    try {
      let result: PauseResult;
      if (circle) {
        if (!online) throw new Error('offline_circle_pause');
        const end = action.kind === 'resume' ? null : endFor(action.choice);
        await setCirclePause(circle.circle_id, end);
        await queryClient.invalidateQueries({ queryKey: circlePauseKey(userId) });
        await queryClient.invalidateQueries({ queryKey: ['map-members'] });
        haptics.success();
        track(
          action.kind === 'resume' ? 'location_sharing_started' : 'location_sharing_paused',
          {},
        );
        router.back();
        return;
      }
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
      const message =
        (e as Error)?.message === 'offline_circle_pause'
          ? 'Necesitas conexión para pausar o reanudar un solo círculo.'
          : toUserMessage(e);
      setError({ message, retry: action });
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
    : paused && !coveredByEveryone
      ? {
          label: circle ? `Reanudar en ${circle.name}` : 'Reanudar ubicación',
          icon: 'play',
          action: { kind: 'resume' },
        }
      : { label: 'Activar pausa', icon: 'pause', action: null };

  const who = circle && !coveredByEveryone ? circle.name : 'Tus círculos';
  const verb = circle && !coveredByEveryone ? 'te ve' : 'te ven';
  const statusTitle = paused
    ? circle && !coveredByEveryone
      ? `En pausa en ${circle.name}`
      : 'Ubicación en pausa'
    : 'Compartiendo ubicación';
  const statusBody = paused
    ? until === 'infinity'
      ? `${who} ${verb} “En pausa” hasta que la reanudes.`
      : `${who} ${verb} “En pausa”. Se reanuda ${formatPauseEnd(until as string, now).toLowerCase()}.`
    : circle
      ? `${circle.name} te ve en el mapa.`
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

        {myCircles.length > 1 || (familyCircleId && myCircles.length > 0) ? (
          <>
            <SectionHeader icon="people-outline" title="Pausar en" />
            <View style={styles.scopes} accessibilityRole="radiogroup">
              {familyCircleId ? null : (
                <PauseScopeRow
                  title="Todos los círculos"
                  subtitle={pauseLabel(everyone, now) ?? 'Nadie te verá en el mapa'}
                  selected={scope === 'all'}
                  disabled={busy}
                  onPress={() => setScope('all')}
                />
              )}
              {myCircles.map((c) => (
                <PauseScopeRow
                  key={c.circle_id}
                  title={c.name}
                  subtitle={pauseLabel(c.until, now) ?? 'Solo este círculo'}
                  selected={scope === c.circle_id}
                  disabled={busy}
                  onPress={() => setScope(c.circle_id)}
                />
              ))}
            </View>
          </>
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

        {!circle && selectedEnd && selectedEnd !== 'infinity' ? (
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
              circleName={circle?.name ?? null}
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

function ConfirmHeader({
  pending,
  end,
  circleName,
}: {
  pending: Pending;
  end: string | null;
  circleName: string | null;
}) {
  const s = useStyles();
  let title: string;
  let body: string;
  if (circleName && pending.kind === 'resume') {
    title = `¿Reanudar en ${circleName}?`;
    body = `${circleName} volverá a verte en el mapa en tiempo real.`;
  } else if (circleName) {
    title = `¿Pausar en ${circleName}?`;
    body =
      end === 'infinity'
        ? `${circleName} te verá “En pausa” hasta que la reanudes. Quien también esté en otro de tus círculos te seguirá viendo.`
        : `${circleName} te verá “En pausa” hasta ${formatPauseEnd(end ?? '').toLowerCase()}. Quien también esté en otro de tus círculos te seguirá viendo.`;
  } else if (pending.kind === 'resume') {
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
  scopes: { gap: spacing.sm },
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
