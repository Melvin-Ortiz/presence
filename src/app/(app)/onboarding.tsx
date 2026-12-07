import { useQueryClient } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, {
  FadeInDown,
  FadeInRight,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  afterIntro,
  INTRO_SLIDES,
  PERMISSION_ICONS,
  progress,
  type Phase,
} from '@/features/onboarding/flow';
import { PermissionExplainer, StatusLight } from '@/features/permissions/components';
import { toUserMessage } from '@/lib/errors';
import { queryKeys } from '@/lib/query';
import { askToEnableLocation, locationServicesEnabled } from '@/location/services';
import { PERMISSIONS, permissionsFor, type PermissionId } from '@/permissions/catalog';
import { markOnboardingDone } from '@/permissions/onboarding';
import { pendingSteps, type Snapshot } from '@/permissions/status';
import { currentPlatform, fixPermission, readSnapshot } from '@/permissions/system';
import { usePermissions } from '@/permissions/use-permissions';
import {
  Button,
  Card,
  Divider,
  ErrorText,
  Icon,
  Loading,
  Text,
  type IconName,
} from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

export default function Onboarding() {
  const permissions = usePermissions();
  if (permissions.isPending) return <Loading />;
  // If reading fails (very unlikely), still walk every step: each one re-reads before acting.
  return <OnboardingFlow initialSnapshot={permissions.data ?? {}} />;
}

function OnboardingFlow({ initialSnapshot }: { initialSnapshot: Snapshot }) {
  const t = useTheme();
  const queryClient = useQueryClient();
  // Frozen at the start so the step count does not jump while permissions change.
  const [steps] = useState<PermissionId[]>(() => pendingSteps(currentPlatform, initialSnapshot));
  const [phase, setPhase] = useState<Phase>({ kind: 'intro', index: 0 });
  const [snapshot, setSnapshot] = useState(initialSnapshot);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fraction = useSharedValue(progress(phase, steps.length));
  useEffect(() => {
    fraction.value = withTiming(progress(phase, steps.length), { duration: 350 });
  }, [phase, steps.length, fraction]);
  const barStyle = useAnimatedStyle(() => ({ width: `${fraction.value * 100}%` }));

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
    // Permissions are useless with the phone's location switch off (docs/03).
    if (!(await locationServicesEnabled())) await askToEnableLocation().catch(() => false);
    void queryClient.invalidateQueries({ queryKey: queryKeys.locationServices });
    router.replace('/');
    if (then) router.push(then);
  }

  const showSkipIntro = phase.kind === 'intro';

  return (
    <SafeAreaView style={[styles.flex, { backgroundColor: t.colors.background }]}>
      <View style={styles.topBar}>
        <View
          style={[styles.track, { backgroundColor: t.colors.surfaceAlt }]}
          accessibilityRole="progressbar"
          accessibilityValue={{
            now: Math.round(progress(phase, steps.length) * 100),
            min: 0,
            max: 100,
          }}
        >
          <Animated.View style={[styles.bar, { backgroundColor: t.colors.primary }, barStyle]} />
        </View>
        {showSkipIntro ? (
          <Button
            label="Saltar"
            variant="ghost"
            size="sm"
            fullWidth={false}
            onPress={() =>
              setPhase(steps.length > 0 ? { kind: 'permission', index: 0 } : { kind: 'done' })
            }
          />
        ) : null}
      </View>

      {phase.kind === 'intro' ? (
        <IntroSlideView
          key={`intro-${phase.index}`}
          index={phase.index}
          onNext={() => setPhase(afterIntro(phase.index, steps.length))}
        />
      ) : phase.kind === 'permission' ? (
        <PermissionStep
          key={`perm-${phase.index}`}
          id={steps[phase.index]}
          position={phase.index + 1}
          total={steps.length}
          busy={busy}
          error={error}
          onAllow={() => void onAllow(phase.index)}
          onSkip={() => void onSkip(phase.index)}
        />
      ) : (
        <Summary snapshot={snapshot} onFinish={onFinish} />
      )}
    </SafeAreaView>
  );
}

function IntroSlideView({ index, onNext }: { index: number; onNext: () => void }) {
  const t = useTheme();
  const slide = INTRO_SLIDES[index];
  const last = index === INTRO_SLIDES.length - 1;
  return (
    <View style={styles.page}>
      <Animated.View entering={FadeInRight.duration(350)} style={styles.center}>
        <LinearGradient
          colors={t.colors.gradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.hero}
        >
          <Icon name={slide.icon} size={72} color="#FFFFFF" />
        </LinearGradient>
        <Text variant="display" align="center" accessibilityRole="header">
          {slide.title}
        </Text>
        <Text tone="muted" align="center" style={styles.lead}>
          {slide.body}
        </Text>
      </Animated.View>
      <View
        style={styles.dots}
        accessibilityLabel={`Pantalla ${index + 1} de ${INTRO_SLIDES.length}`}
      >
        {INTRO_SLIDES.map((s, i) => (
          <View
            key={s.key}
            style={[
              styles.dot,
              { backgroundColor: i === index ? t.colors.primary : t.colors.border },
              i === index && styles.dotActive,
            ]}
          />
        ))}
      </View>
      <Button
        label={last ? 'Configurar permisos' : 'Siguiente'}
        icon={last ? 'shield-checkmark-outline' : 'arrow-forward'}
        onPress={onNext}
      />
    </View>
  );
}

function PermissionStep({
  id,
  position,
  total,
  busy,
  error,
  onAllow,
  onSkip,
}: {
  id: PermissionId;
  position: number;
  total: number;
  busy: boolean;
  error: string | null;
  onAllow: () => void;
  onSkip: () => void;
}) {
  const t = useTheme();
  const entry = PERMISSIONS[id];
  return (
    <View style={styles.flex}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Animated.View entering={FadeInRight.duration(300)} style={styles.stepBody}>
          <View style={styles.stepHead}>
            <View style={[styles.permIcon, { backgroundColor: t.colors.primarySoft }]}>
              <Icon name={PERMISSION_ICONS[id] as IconName} size={36} color={t.colors.primary} />
            </View>
            <Text variant="overline" tone="primary">
              {`Permiso ${position} de ${total}`}
            </Text>
          </View>
          <Card>
            <PermissionExplainer entry={entry} />
          </Card>
          <ErrorText>{error}</ErrorText>
        </Animated.View>
      </ScrollView>
      <View style={[styles.actions, { borderTopColor: t.colors.divider }]}>
        <Button label="Continuar" icon="checkmark" onPress={onAllow} loading={busy} />
        <Button label="Ahora no" variant="ghost" onPress={onSkip} disabled={busy} />
      </View>
    </View>
  );
}

function Summary({
  snapshot,
  onFinish,
}: {
  snapshot: Snapshot;
  onFinish: (then?: '/settings/notifications') => Promise<void>;
}) {
  const t = useTheme();
  const list = permissionsFor(currentPlatform);
  return (
    <View style={styles.flex}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Animated.View entering={FadeInDown.duration(400)} style={styles.center}>
          <View style={[styles.permIcon, styles.doneIcon, { backgroundColor: t.colors.okSoft }]}>
            <Icon name="checkmark-done" size={44} color={t.colors.ok} />
          </View>
          <Text variant="title" align="center" accessibilityRole="header">
            ¡Todo listo!
          </Text>
          <Text tone="muted" align="center">
            Así quedaron tus permisos. Puedes cambiarlos cuando quieras en Ajustes › Estado de
            permisos.
          </Text>
        </Animated.View>
        <Card>
          {list.map((p, i) => (
            <View key={p.id}>
              {i > 0 ? <Divider /> : null}
              <View style={styles.summaryRow}>
                <Text variant="label">{p.title}</Text>
                <StatusLight id={p.id} state={snapshot[p.id]} />
              </View>
            </View>
          ))}
        </Card>
        <Card>
          <View style={styles.tip}>
            <Icon name="notifications-outline" color={t.colors.primary} />
            <Text variant="caption" tone="muted" style={styles.flex}>
              Para recibir avisos de mensajes con la app cerrada, configura ntfy (gratis, un solo
              paso).
            </Text>
          </View>
          <Button
            label="Configurar avisos"
            variant="secondary"
            size="md"
            onPress={() => void onFinish('/settings/notifications')}
          />
        </Card>
      </ScrollView>
      <View style={[styles.actions, { borderTopColor: t.colors.divider }]}>
        <Button label="Ir al mapa" icon="map" onPress={() => void onFinish()} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    minHeight: 52,
  },
  track: { flex: 1, height: 6, borderRadius: 3, overflow: 'hidden' },
  bar: { height: '100%', borderRadius: 3 },
  page: { flex: 1, padding: spacing.lg, justifyContent: 'space-between' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md },
  hero: {
    width: 168,
    height: 168,
    borderRadius: 84,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  lead: { maxWidth: 340 },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
  dotActive: { width: 24 },
  scroll: { padding: spacing.lg, gap: spacing.md },
  stepBody: { gap: spacing.md },
  stepHead: { alignItems: 'center', gap: spacing.sm },
  permIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneIcon: { width: 96, height: 96, borderRadius: 48, marginTop: spacing.lg },
  summaryRow: { gap: spacing.xs, paddingVertical: spacing.sm },
  tip: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
  actions: {
    padding: spacing.lg,
    paddingTop: spacing.md,
    gap: spacing.xs,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
