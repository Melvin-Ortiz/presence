// Building blocks of the Pause screen (docs/specs: "Rediseño pantalla Pausa").
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  ZoomIn,
  ZoomOut,
} from 'react-native-reanimated';

import { mix } from '@/ui/color';
import { GlyphIcon, Icon, type IconName, Skeleton, Text } from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { Illustration } from '@/ui/Illustration';
import { radius, spacing } from '@/ui/theme';
import { makeStyles, useTheme } from '@/ui/ThemeProvider';

const SELECT_MS = 180;

// ---------------------------------------------------------------- hero art

/** Shield with a pause sign over a map tile. Floats while sharing; holds still when paused. */
export function PauseHero({ paused, size = 112 }: { paused: boolean; size?: number }) {
  return (
    <View style={{ width: size }}>
      <Illustration name="pauseHero" height={size} motion={paused ? 'still' : 'float'} />
    </View>
  );
}

export function PauseStatusCard({
  paused,
  title,
  body,
  countdown,
}: {
  paused: boolean;
  title: string;
  body: string;
  countdown?: string | null;
}) {
  const t = useTheme();
  const s = useStyles();
  const tone = paused ? t.colors.warn : t.colors.ok;
  return (
    <LinearGradient
      colors={[t.colors.primarySoft, t.scheme === 'dark' ? t.colors.surface : '#FFFFFF']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={s.status}
      accessible
      accessibilityRole="header"
      accessibilityLabel={`${paused ? 'En pausa' : 'En vivo'}. ${title}. ${body}${
        countdown ? `. Se reanuda en ${countdown}` : ''
      }`}
    >
      <View style={s.statusText}>
        <View style={[s.badge, { backgroundColor: paused ? t.colors.warnSoft : t.colors.okSoft }]}>
          <Text variant="label" color={tone}>
            {paused ? 'En pausa' : 'En vivo'}
          </Text>
        </View>
        <Text variant="heading">{title}</Text>
        <Text variant="body" tone="muted">
          {body}
        </Text>
        {countdown ? (
          <View style={[s.countdown, { backgroundColor: t.colors.surface }]}>
            <Icon name="hourglass-outline" size={16} color={t.colors.primary} />
            <Text variant="label" color={t.colors.primary}>
              Se reanuda en {countdown}
            </Text>
          </View>
        ) : null}
      </View>
      <PauseHero paused={paused} />
    </LinearGradient>
  );
}

// ---------------------------------------------------------------- section header

export function SectionHeader({ icon, title }: { icon: IconName; title: string }) {
  const t = useTheme();
  return (
    <View style={styles.sectionHeader} accessibilityRole="header">
      <Icon name={icon} size={18} color={t.colors.primary} />
      <Text variant="subheading">{title}</Text>
    </View>
  );
}

// ---------------------------------------------------------------- option card

function useSelection(selected: boolean, base?: string) {
  const t = useTheme();
  const progress = useSharedValue(selected ? 1 : 0);
  useEffect(() => {
    progress.set(withTiming(selected ? 1 : 0, { duration: SELECT_MS }));
  }, [selected, progress]);
  const idle = t.colors.border;
  const active = t.colors.primary;
  const bg = base ?? t.colors.surface;
  // Opaque on purpose: a see-through fill over a card with an Android shadow (elevation)
  // shows the shadow through it as a gray box.
  const tint = mix(bg, t.colors.primary, t.scheme === 'dark' ? 0.16 : 0.07);
  return useAnimatedStyle(() => ({
    borderColor: interpolateColor(progress.get(), [0, 1], [idle, active]),
    backgroundColor: interpolateColor(progress.get(), [0, 1], [bg, tint]),
  }));
}

function Check({ visible }: { visible: boolean }) {
  const t = useTheme();
  if (!visible) return null;
  return (
    <Animated.View
      entering={ZoomIn.duration(SELECT_MS)}
      exiting={ZoomOut.duration(SELECT_MS)}
      style={[styles.check, { backgroundColor: t.colors.primary }]}
    >
      <Icon name="checkmark" size={14} color={t.colors.onPrimary} />
    </Animated.View>
  );
}

export function PauseOptionCard({
  icon,
  title,
  subtitle,
  selected,
  disabled,
  onPress,
}: {
  icon: IconName;
  title: string;
  subtitle: string;
  selected: boolean;
  disabled?: boolean;
  onPress: () => void;
}) {
  const t = useTheme();
  const s = useStyles();
  const frame = useSelection(selected);
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={title}
      accessibilityHint={subtitle}
      accessibilityState={{ checked: selected, disabled }}
      disabled={disabled}
      onPress={() => {
        haptics.tap();
        onPress();
      }}
      style={({ pressed }) => [styles.optionSlot, pressed && styles.pressed]}
    >
      <Animated.View style={[s.option, t.scheme === 'light' && t.shadows.sm, frame]}>
        <GlyphIcon
          name={icon}
          size={28}
          color={t.colors.primary}
          bg={t.colors.primarySoft}
          style={s.optionIcon}
        />
        <Text variant="bodyStrong">{title}</Text>
        <Text variant="caption" tone="muted">
          {subtitle}
        </Text>
        <View style={styles.checkSlot}>
          <Check visible={selected} />
        </View>
      </Animated.View>
    </Pressable>
  );
}

// ---------------------------------------------------------------- custom row

export function PauseScheduleRow({
  value,
  selected,
  disabled,
  onPress,
}: {
  /** "lun 14 dic, 08:00" once a custom end is chosen. */
  value: string | null;
  selected: boolean;
  disabled?: boolean;
  onPress: () => void;
}) {
  const t = useTheme();
  const s = useStyles();
  const frame = useSelection(selected, t.colors.surfaceAlt);
  const subtitle = value ? `Hasta ${value}` : 'Fecha y hora exactas';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Pausa personalizada"
      accessibilityHint={subtitle}
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={() => {
        haptics.tap();
        onPress();
      }}
      style={({ pressed }) => pressed && styles.pressed}
    >
      <Animated.View style={[s.schedule, frame]}>
        <GlyphIcon
          name="calendar-outline"
          size={24}
          color={t.colors.primary}
          bg={t.colors.primarySoft}
          style={s.optionIcon}
        />
        <View style={styles.flex}>
          <Text variant="bodyStrong">Pausa personalizada</Text>
          <Text variant="caption" tone="muted">
            {subtitle}
          </Text>
        </View>
        {selected ? (
          <Check visible />
        ) : (
          <Icon name="chevron-forward" size={20} color={t.colors.subtle} />
        )}
      </Animated.View>
    </Pressable>
  );
}

// ---------------------------------------------------------------- scope (all or one circle)

/** One choice of "Pausar en": every circle, or a single one (D33). */
export function PauseScopeRow({
  title,
  subtitle,
  selected,
  disabled,
  onPress,
}: {
  title: string;
  subtitle: string;
  selected: boolean;
  disabled?: boolean;
  onPress: () => void;
}) {
  const s = useStyles();
  const frame = useSelection(selected);
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={title}
      accessibilityHint={subtitle}
      accessibilityState={{ checked: selected, disabled }}
      disabled={disabled}
      onPress={() => {
        haptics.tap();
        onPress();
      }}
      style={({ pressed }) => pressed && styles.pressed}
    >
      <Animated.View style={[s.scope, frame]}>
        <View style={styles.flex}>
          <Text variant="bodyStrong" numberOfLines={1}>
            {title}
          </Text>
          <Text variant="caption" tone="muted" numberOfLines={1}>
            {subtitle}
          </Text>
        </View>
        {selected ? <Check visible /> : <View style={[styles.check, s.ring]} />}
      </Animated.View>
    </Pressable>
  );
}

// ---------------------------------------------------------------- privacy notice

const PRIVACY: { icon: IconName; text: string }[] = [
  { icon: 'eye-off-outline', text: 'Nadie te ve en pausa.' },
  { icon: 'chatbubbles-outline', text: 'Los chats siguen activos.' },
  { icon: 'play-circle-outline', text: 'Reanuda cuando quieras.' },
];

export function PrivacyNotice() {
  const t = useTheme();
  const s = useStyles();
  return (
    <View
      style={s.privacy}
      accessible
      accessibilityLabel={`Tu privacidad, primero. ${PRIVACY.map((p) => p.text).join(' ')}`}
    >
      <View style={styles.privacyText}>
        <View style={styles.privacyHead}>
          <Text variant="bodyStrong" style={styles.flex}>
            Tu privacidad, primero
          </Text>
        </View>
        {PRIVACY.map((p) => (
          <View key={p.icon} style={styles.privacyRow}>
            <Icon name={p.icon} size={18} color={t.colors.primary} />
            <Text variant="caption" tone="muted" style={styles.flex}>
              {p.text}
            </Text>
          </View>
        ))}
      </View>
      <View style={styles.privacyArt}>
        <Illustration name="pausePrivacy" height={84} motion="still" halo={false} />
      </View>
    </View>
  );
}

// ---------------------------------------------------------------- skeleton

export function PauseSkeleton() {
  const s = useStyles();
  return (
    <View style={s.skeleton} accessibilityLabel="Cargando" accessibilityRole="progressbar">
      <Skeleton width="100%" height={168} rounded={radius.xl} />
      <Skeleton width={160} height={20} />
      <View style={styles.optionsRow}>
        <View style={styles.flex}>
          <Skeleton width="100%" height={116} rounded={radius.xl} />
        </View>
        <View style={styles.flex}>
          <Skeleton width="100%" height={116} rounded={radius.xl} />
        </View>
      </View>
      <View style={styles.optionsRow}>
        <View style={styles.flex}>
          <Skeleton width="100%" height={116} rounded={radius.xl} />
        </View>
        <View style={styles.flex}>
          <Skeleton width="100%" height={116} rounded={radius.xl} />
        </View>
      </View>
      <Skeleton width="100%" height={76} rounded={radius.lg} />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  privacyText: { flex: 1, gap: spacing.sm + 2 },
  privacyArt: { width: 92, alignSelf: 'center' },
  // Scale only: lowering the opacity of a view that holds a shadowed card makes Android draw it
  // through an offscreen layer, which leaves a light box inside the card while pressed.
  pressed: { transform: [{ scale: 0.98 }] },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.sm,
    marginLeft: 2,
  },
  optionSlot: { flexBasis: '46%', flexGrow: 1 },
  optionsRow: { flexDirection: 'row', gap: 12 },
  checkSlot: { position: 'absolute', top: 12, right: 12 },
  check: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  privacyHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  privacyRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm, paddingLeft: 4 },
});

const useStyles = makeStyles((t) => ({
  status: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md + 4,
    borderRadius: radius.xl,
    borderWidth: t.scheme === 'dark' ? 1 : 0,
    borderColor: t.colors.border,
    overflow: 'hidden',
  },
  statusText: { flex: 1, gap: 6, alignItems: 'flex-start' },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  countdown: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.pill,
    marginTop: 2,
  },
  option: {
    minHeight: 116,
    padding: spacing.md,
    gap: 4,
    borderRadius: radius.xl,
    borderWidth: 2,
  },
  optionIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  scope: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderRadius: radius.lg,
    borderWidth: 2,
  },
  ring: { borderWidth: 2, borderColor: t.colors.border },
  schedule: {
    minHeight: 76,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
    borderRadius: radius.lg,
    borderWidth: 2,
  },
  privacy: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.xl,
    backgroundColor: t.colors.primarySoft,
  },
  skeleton: { gap: spacing.md, padding: spacing.md },
}));
