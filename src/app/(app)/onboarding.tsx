import { useQueryClient } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  AppState,
  BackHandler,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  FadeIn,
  FadeInDown,
  FadeInRight,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useUserId } from '@/features/auth/session';
import { markSetupShown } from '@/features/notifications/setup-prompt';
import { PageDots, PermissionSections, SummaryRow } from '@/features/onboarding/components';
import {
  afterIntro,
  INTRO_SLIDES,
  PERMISSION_ICONS,
  progress,
  summaryStatus,
  type Phase,
} from '@/features/onboarding/flow';
import { toUserMessage } from '@/lib/errors';
import { queryKeys } from '@/lib/query';
import { askToEnableLocation, locationServicesEnabled } from '@/location/services';
import { PERMISSIONS, permissionsFor, type PermissionId } from '@/permissions/catalog';
import { markReleaseSeen } from '@/lib/changelog';
import { markOnboardingDone } from '@/permissions/onboarding';
import { pendingSteps, type PermissionState, type Snapshot } from '@/permissions/status';
import { currentPlatform, fixPermission, readSnapshot } from '@/permissions/system';
import { usePermissions } from '@/permissions/use-permissions';
import {
  Button,
  Divider,
  ErrorText,
  Icon,
  IconButton,
  Loading,
  Text,
  type IconName,
} from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { Illustration } from '@/ui/Illustration';
import type { IllustrationName } from '@/ui/illustrations';
import { radius, spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';
import { track } from '@/lib/telemetry';

export default function Onboarding() {
  const permissions = usePermissions();
  if (permissions.isPending) return <Loading />;
  // If reading fails (very unlikely), still walk every step: each one re-reads before acting.
  return <OnboardingFlow initialSnapshot={permissions.data ?? {}} />;
}

function OnboardingFlow({ initialSnapshot }: { initialSnapshot: Snapshot }) {
  const userId = useUserId();
  const t = useTheme();
  const queryClient = useQueryClient();
  // Frozen at the start so the step count does not jump while permissions change.
  const [steps] = useState<PermissionId[]>(() => pendingSteps(currentPlatform, initialSnapshot));
  const [phase, setPhase] = useState<Phase>({ kind: 'intro', index: 0 });
  const [snapshot, setSnapshot] = useState(initialSnapshot);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fixing, setFixing] = useState<PermissionId | null>(null);

  const fraction = useSharedValue(progress(phase, steps.length));
  useEffect(() => {
    fraction.set(withTiming(progress(phase, steps.length), { duration: 350 }));
  }, [phase, steps.length, fraction]);
  const barStyle = useAnimatedStyle(() => ({ width: `${fraction.get() * 100}%` }));

  function advanceFrom(index: number, fresh: Snapshot) {
    setSnapshot(fresh);
    queryClient.setQueryData(queryKeys.permissions, fresh);
    // Skip later steps that an earlier dialog already granted (e.g. "Precisa" chosen in step 1).
    let next = index + 1;
    while (next < steps.length && fresh[steps[next]] === 'granted') next++;
    setPhase(next < steps.length ? { kind: 'permission', index: next } : { kind: 'done' });
  }

  async function onAllow(index: number) {
    setBusy(true);
    setError(null);
    try {
      await fixPermission(steps[index], await readSnapshot());
      const fresh = await readSnapshot();
      if (fresh[steps[index]] === 'granted') haptics.success();
      advanceFrom(index, fresh);
    } catch (e) {
      setError(toUserMessage(e));
    } finally {
      setBusy(false);
    }
  }

  async function onSkip(index: number) {
    setError(null);
    advanceFrom(index, await readSnapshot().catch(() => snapshot));
  }

  async function onFinish(then?: '/settings/notifications') {
    markOnboardingDone();
    track('onboarding_completed', { skipped: false });
    // New installs start on the latest notes; only later updates show "Novedades".
    markReleaseSeen();
    // Permissions are useless with the phone's location switch off (docs/03).
    if (!(await locationServicesEnabled())) await askToEnableLocation().catch(() => false);
    void queryClient.invalidateQueries({ queryKey: queryKeys.locationServices });
    router.replace('/');
    // Already on its way to the ntfy guide: no second offer on the map.
    if (then) {
      markSetupShown(userId);
      router.push(then);
    }
  }

  function goBack(): boolean {
    if (busy) return true;
    if (phase.kind === 'permission') {
      setError(null);
      setPhase(
        phase.index > 0
          ? { kind: 'permission', index: phase.index - 1 }
          : { kind: 'intro', index: INTRO_SLIDES.length - 1 },
      );
      return true;
    }
    if (phase.kind === 'intro' && phase.index > 0) {
      setPhase({ kind: 'intro', index: phase.index - 1 });
      return true;
    }
    return false;
  }

  // Android back button walks the flow backwards instead of leaving it.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', goBack);
    return () => sub.remove();
  });

  // Coming back from the phone's Settings: re-read so the summary shows the real state.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s !== 'active') return;
      void readSnapshot()
        .then((fresh) => {
          setSnapshot(fresh);
          queryClient.setQueryData(queryKeys.permissions, fresh);
        })
        .catch(() => {});
    });
    return () => sub.remove();
  }, [queryClient]);

  async function onFixRow(id: PermissionId) {
    setFixing(id);
    try {
      await fixPermission(id, await readSnapshot());
      const fresh = await readSnapshot();
      if (fresh[id] === 'granted') haptics.success();
      setSnapshot(fresh);
      queryClient.setQueryData(queryKeys.permissions, fresh);
    } catch (e) {
      setError(toUserMessage(e));
    } finally {
      setFixing(null);
    }
  }

  const canGoBack = phase.kind === 'permission' || (phase.kind === 'intro' && phase.index > 0);

  return (
    <SafeAreaView style={[styles.flex, { backgroundColor: t.colors.background }]}>
      <View style={styles.topBar}>
        {canGoBack ? (
          <IconButton icon="arrow-back" label="Atrás" size={44} onPress={() => goBack()} />
        ) : null}
        <View
          style={[styles.track, { backgroundColor: t.colors.surfaceAlt }]}
          accessibilityRole="progressbar"
          accessibilityLabel="Progreso de la configuración"
          accessibilityValue={{
            now: Math.round(progress(phase, steps.length) * 100),
            min: 0,
            max: 100,
          }}
        >
          <Animated.View style={[styles.bar, barStyle]}>
            <LinearGradient
              colors={t.colors.gradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={StyleSheet.absoluteFill}
            />
          </Animated.View>
        </View>
        {phase.kind === 'intro' ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Saltar la presentación"
            accessibilityHint="Pasa a los permisos; no concede ninguno"
            hitSlop={10}
            onPress={() =>
              setPhase(steps.length > 0 ? { kind: 'permission', index: 0 } : { kind: 'done' })
            }
            style={styles.skip}
          >
            <Text variant="label" tone="primary">
              Saltar
            </Text>
          </Pressable>
        ) : null}
      </View>

      {phase.kind === 'intro' ? (
        <IntroSlideView
          key={`intro-${phase.index}`}
          index={phase.index}
          onNext={() => setPhase(afterIntro(phase.index, steps.length))}
          onPrev={goBack}
        />
      ) : phase.kind === 'permission' ? (
        <PermissionStep
          key={`perm-${phase.index}`}
          id={steps[phase.index]}
          state={snapshot[steps[phase.index]]}
          position={phase.index + 1}
          total={steps.length}
          busy={busy}
          error={error}
          onAllow={() => void onAllow(phase.index)}
          onSkip={() => void onSkip(phase.index)}
        />
      ) : (
        <Summary
          snapshot={snapshot}
          fixing={fixing}
          error={error}
          onFix={(id) => void onFixRow(id)}
          onFinish={onFinish}
        />
      )}
    </SafeAreaView>
  );
}

const SLIDE_ART: Record<string, IllustrationName> = {
  map: 'onboarding1',
  chat: 'onboarding2',
  privacy: 'onboarding3',
};

function IntroSlideView({
  index,
  onNext,
  onPrev,
}: {
  index: number;
  onNext: () => void;
  onPrev: () => void;
}) {
  const slide = INTRO_SLIDES[index];
  const last = index === INTRO_SLIDES.length - 1;
  const { height } = useWindowDimensions();
  // The art takes about a third of the screen: big on tall phones, never pushing the text off.
  const artHeight = Math.round(Math.min(340, Math.max(200, height * 0.36)));
  // Swipe left for the next slide and right for the previous one, like any onboarding pager.
  const swipe = Gesture.Pan()
    .activeOffsetX([-24, 24])
    .failOffsetY([-16, 16])
    .runOnJS(true)
    .onEnd((e) => {
      if (e.translationX < -60 || e.velocityX < -600) {
        haptics.tap();
        onNext();
      } else if ((e.translationX > 60 || e.velocityX > 600) && index > 0) {
        haptics.tap();
        onPrev();
      }
    });
  return (
    <GestureDetector gesture={swipe}>
      <View style={styles.flex}>
        <ScrollView contentContainerStyle={styles.introScroll} bounces={false}>
          <Animated.View key={slide.key} entering={FadeIn.duration(260)} style={styles.introBody}>
            <Illustration
              name={SLIDE_ART[slide.key] ?? 'onboarding1'}
              height={artHeight}
              maxWidth={420}
              priority="high"
            />
            <View style={styles.introText}>
              <Text variant="display" align="center" accessibilityRole="header">
                {slide.title}
              </Text>
              <Text tone="muted" align="center" style={styles.lead}>
                {slide.body}
              </Text>
            </View>
          </Animated.View>
        </ScrollView>
        <View style={styles.footer}>
          <PageDots count={INTRO_SLIDES.length} index={index} />
          <Button
            label={last ? 'Configurar permisos' : 'Siguiente'}
            icon={last ? 'shield-checkmark-outline' : 'arrow-forward'}
            onPress={onNext}
          />
        </View>
      </View>
    </GestureDetector>
  );
}

/** What happens when the person taps "Continuar", said before it happens. */
function nextStepHint(id: PermissionId, state: PermissionState | undefined): string {
  if (state === 'granted') return 'Ya está activado en este teléfono.';
  if (state === 'blocked') return 'Se abrirán los Ajustes del teléfono para activarlo.';
  if (id === 'battery') return 'Se abrirá una pantalla de Android para confirmarlo.';
  if (id === 'background_refresh') return 'Se abrirán los Ajustes del iPhone.';
  return 'Al continuar verás el aviso del sistema para permitirlo.';
}

function PermissionStep({
  id,
  state,
  position,
  total,
  busy,
  error,
  onAllow,
  onSkip,
}: {
  id: PermissionId;
  state: PermissionState | undefined;
  position: number;
  total: number;
  busy: boolean;
  error: string | null;
  onAllow: () => void;
  onSkip: () => void;
}) {
  const t = useTheme();
  const entry = PERMISSIONS[id];
  const icon = PERMISSION_ICONS[id] as IconName;
  const granted = state === 'granted';
  return (
    <View style={styles.flex}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Animated.View entering={FadeInRight.duration(240)} style={styles.stepBody}>
          <View style={styles.stepHead}>
            <View style={[styles.permRing, { backgroundColor: t.colors.primarySoft }]}>
              <LinearGradient
                colors={t.colors.gradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.permIcon}
              >
                <Icon name={icon} size={34} color="#FFFFFF" />
              </LinearGradient>
            </View>
            <Text variant="overline" tone="primary">
              {`Permiso ${position} de ${total}`}
            </Text>
            <Text variant="title" align="center" accessibilityRole="header">
              {entry.title}
            </Text>
          </View>
          <PermissionSections entry={entry} icon={icon} />
          <ErrorText>{error}</ErrorText>
        </Animated.View>
      </ScrollView>
      <View style={styles.footer}>
        <View style={styles.hint}>
          <Icon
            name={granted ? 'checkmark-circle' : 'information-circle-outline'}
            size={16}
            color={granted ? t.colors.ok : t.colors.subtle}
          />
          <Text variant="caption" tone="subtle" style={styles.shrink}>
            {nextStepHint(id, state)}
          </Text>
        </View>
        <Button
          label={granted ? 'Siguiente' : state === 'blocked' ? 'Abrir Ajustes' : 'Continuar'}
          icon={granted ? 'arrow-forward' : state === 'blocked' ? 'open-outline' : undefined}
          onPress={granted ? onSkip : onAllow}
          loading={busy}
        />
        {granted ? null : (
          <Button label="Ahora no" variant="ghost" onPress={onSkip} disabled={busy} />
        )}
      </View>
    </View>
  );
}

function Summary({
  snapshot,
  fixing,
  error,
  onFix,
  onFinish,
}: {
  snapshot: Snapshot;
  fixing: PermissionId | null;
  error: string | null;
  onFix: (id: PermissionId) => void;
  onFinish: (then?: '/settings/notifications') => Promise<void>;
}) {
  const t = useTheme();
  const list = permissionsFor(currentPlatform);
  const allOn = list.every((p) => snapshot[p.id] === 'granted');
  const noLocation = snapshot.location_foreground !== 'granted';
  return (
    <View style={styles.flex}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Animated.View entering={FadeInDown.duration(300)} style={styles.summaryHead}>
          <View style={styles.badgeWrap}>
            <View style={styles.sparkL}>
              <Icon name="sparkles" size={20} color={t.colors.primary} />
            </View>
            <View style={styles.sparkR}>
              <Icon name="sparkles" size={16} color={t.colors.primary} />
            </View>
            <View
              style={[styles.permRing, styles.doneRing, { backgroundColor: t.colors.primarySoft }]}
            >
              <LinearGradient
                colors={t.colors.gradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={[styles.permIcon, styles.doneIcon]}
              >
                <Icon name="checkmark" size={42} color="#FFFFFF" />
              </LinearGradient>
            </View>
          </View>
          <Text variant="title" align="center" accessibilityRole="header">
            {allOn ? 'Tu Presence está listo' : 'Tu Presence está casi listo'}
          </Text>
          <Text tone="muted" align="center" style={styles.lead}>
            {allOn
              ? 'Todo quedó activado en este teléfono.'
              : 'Revisa qué funciones están habilitadas y completa lo que falte.'}
          </Text>
        </Animated.View>
        <View
          style={[
            styles.listCard,
            { backgroundColor: t.colors.surface, borderColor: t.colors.border },
          ]}
        >
          {list.map((p, i) => (
            <View key={p.id}>
              {i > 0 ? <Divider inset={48} /> : null}
              <SummaryRow
                icon={PERMISSION_ICONS[p.id] as IconName}
                title={p.label}
                status={summaryStatus(
                  p.id,
                  snapshot[p.id],
                  snapshot.location_foreground,
                  p.requirement === 'required',
                )}
                busy={fixing === p.id}
                onFix={() => onFix(p.id)}
              />
            </View>
          ))}
        </View>
        <ErrorText>{error}</ErrorText>
        {noLocation ? (
          <View style={[styles.note, { backgroundColor: t.colors.warnSoft }]}>
            <Icon name="location-outline" size={18} color={t.colors.warn} />
            <Text variant="caption" style={styles.shrink}>
              Sin el permiso de ubicación no aparecerás en el mapa. Puedes activarlo aquí o más
              tarde en Ajustes › Estado de permisos.
            </Text>
          </View>
        ) : null}
        <View
          style={[
            styles.ntfy,
            { backgroundColor: t.colors.primarySoft, borderColor: t.colors.border },
          ]}
        >
          <View style={styles.ntfyHead}>
            <View style={[styles.ntfyIcon, { backgroundColor: t.colors.surface }]}>
              <Icon name="notifications-outline" size={20} color={t.colors.primary} />
            </View>
            <View style={styles.flex}>
              <Text variant="bodyStrong">Avisos con la app cerrada</Text>
              <Text variant="caption" tone="muted">
                Llegan a través de ntfy, una app gratuita aparte de Presence. Se configura una sola
                vez desde Ajustes › Avisos de mensajes.
              </Text>
            </View>
          </View>
          <Button
            label="Configurar avisos"
            icon="arrow-forward"
            variant="secondary"
            size="md"
            onPress={() => void onFinish('/settings/notifications')}
          />
        </View>
      </ScrollView>
      <View style={styles.footer}>
        <Button label="Ir al mapa" icon="map" onPress={() => void onFinish()} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  shrink: { flexShrink: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 4,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    minHeight: 60,
  },
  track: { flex: 1, height: 6, borderRadius: 3, overflow: 'hidden' },
  bar: { height: '100%', borderRadius: 3, overflow: 'hidden' },
  skip: { minHeight: 44, justifyContent: 'center' },
  introScroll: { flexGrow: 1, justifyContent: 'center', padding: spacing.lg },
  introBody: { alignItems: 'center', gap: spacing.lg },
  introText: { alignItems: 'center', gap: spacing.sm + 4 },
  lead: { maxWidth: 340 },
  scroll: { padding: spacing.lg, paddingTop: spacing.sm, gap: spacing.md },
  stepBody: { gap: spacing.lg },
  stepHead: { alignItems: 'center', gap: spacing.sm },
  permRing: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  permIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryHead: { alignItems: 'center', gap: spacing.sm, paddingTop: spacing.sm },
  badgeWrap: { paddingHorizontal: 36 },
  sparkL: { position: 'absolute', left: 0, top: 18 },
  sparkR: { position: 'absolute', right: 6, top: 0 },
  doneRing: { width: 104, height: 104, borderRadius: 52 },
  doneIcon: { width: 80, height: 80, borderRadius: 40 },
  listCard: {
    borderRadius: radius.xl,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: spacing.xs,
  },
  note: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.sm + 4,
    borderRadius: radius.md,
  },
  ntfy: {
    gap: spacing.sm + 4,
    padding: spacing.md,
    borderRadius: radius.xl,
    borderWidth: StyleSheet.hairlineWidth,
  },
  ntfyHead: { flexDirection: 'row', gap: spacing.sm + 4, alignItems: 'flex-start' },
  ntfyIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    gap: spacing.sm,
  },
  hint: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
});
