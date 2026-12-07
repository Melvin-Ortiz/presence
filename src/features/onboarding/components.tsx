import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, View } from 'react-native';

import { ManufacturerSteps } from '@/features/permissions/components';
import type { PermissionEntry } from '@/permissions/catalog';
import { currentPlatform } from '@/permissions/system';
import { withAlpha } from '@/ui/color';
import { Icon, Text, type IconName } from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { fontFamily, radius, spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

import type { SummaryStatus, SummaryTone } from './flow';

/**
 * Product illustration of the intro slides, drawn with views (no image assets): a tilted map
 * plane with streets and small pins, and a large gradient pin with the slide icon and an orbit.
 */
export function OnboardingHero({ icon }: { icon: IconName }) {
  const t = useTheme();
  const p = t.colors.primary;
  return (
    <View
      style={styles.hero}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <View
        style={[styles.glow, { backgroundColor: withAlpha(p, t.scheme === 'dark' ? 0.16 : 0.1) }]}
      />
      <View
        style={[
          styles.glowInner,
          { backgroundColor: withAlpha(p, t.scheme === 'dark' ? 0.14 : 0.08) },
        ]}
      />
      <View
        style={[
          styles.plane,
          { backgroundColor: t.colors.surface, borderColor: withAlpha(p, 0.25) },
        ]}
      >
        {[0.2, 0.4, 0.6, 0.8].map((x) => (
          <View
            key={`v${x}`}
            style={[styles.vLine, { left: `${x * 100}%`, backgroundColor: t.colors.border }]}
          />
        ))}
        {[0.25, 0.5, 0.75].map((y) => (
          <View
            key={`h${y}`}
            style={[styles.hLine, { top: `${y * 100}%`, backgroundColor: t.colors.border }]}
          />
        ))}
        <View style={[styles.road, { backgroundColor: withAlpha(p, 0.22) }]} />
        <View style={[styles.road2, { backgroundColor: withAlpha(p, 0.16) }]} />
        <View style={[styles.park, { backgroundColor: withAlpha(t.colors.ok, 0.18) }]} />
      </View>
      {PINS.map((pin) => (
        <View key={pin.key} style={[styles.smallPin, pin.style]}>
          <Icon name="location" size={pin.size} color={withAlpha(p, pin.alpha)} />
        </View>
      ))}
      <View style={[styles.orbit, { borderColor: withAlpha(p, 0.55) }]} />
      <View style={styles.bigPin}>
        <LinearGradient
          colors={t.colors.gradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.pinHead, { borderColor: t.colors.surface, shadowColor: p }]}
        >
          <Icon name={icon} size={46} color="#FFFFFF" />
        </LinearGradient>
        <View style={[styles.pinTail, { borderTopColor: t.colors.surface }]} />
      </View>
    </View>
  );
}

const PINS = [
  { key: 'a', size: 22, alpha: 0.9, style: { left: 34, top: 70 } },
  { key: 'b', size: 18, alpha: 0.7, style: { right: 40, top: 58 } },
  { key: 'c', size: 24, alpha: 0.85, style: { left: 58, bottom: 34 } },
  { key: 'd', size: 22, alpha: 0.8, style: { right: 56, bottom: 40 } },
];

/** Page indicator of the intro (the active page is a wider bar, not just a color). */
export function PageDots({ count, index }: { count: number; index: number }) {
  const t = useTheme();
  return (
    <View style={styles.dots} accessible accessibilityLabel={`Pantalla ${index + 1} de ${count}`}>
      {Array.from({ length: count }, (_, i) => (
        <View
          key={i}
          style={[
            styles.dot,
            { backgroundColor: i === index ? t.colors.primary : t.colors.border },
            i === index && styles.dotActive,
          ]}
        />
      ))}
    </View>
  );
}

/** The three or four short blocks that explain one permission, each with its own icon. */
export function PermissionSections({ entry, icon }: { entry: PermissionEntry; icon: IconName }) {
  const how = entry.how?.[currentPlatform];
  return (
    <View style={styles.sections}>
      <Section icon={icon} label="Qué permite" text={entry.what} />
      <Section icon="people" label="Para qué lo usamos" text={entry.why} />
      {how ? <Section icon="hand-left" label="Qué elegir" text={how} /> : null}
      {entry.id === 'battery' ? (
        <SectionCard icon="phone-portrait">
          <ManufacturerSteps />
        </SectionCard>
      ) : null}
      <Section icon="shield-half" label="Si no lo permites" text={entry.ifDenied} />
    </View>
  );
}

function Section({ icon, label, text }: { icon: IconName; label: string; text: string }) {
  return (
    <SectionCard icon={icon}>
      <Text variant="overline" tone="primary">
        {label}
      </Text>
      <Text>{text}</Text>
    </SectionCard>
  );
}

function SectionCard({ icon, children }: { icon: IconName; children: React.ReactNode }) {
  const t = useTheme();
  return (
    <View
      style={[styles.section, { backgroundColor: t.colors.surface, borderColor: t.colors.border }]}
    >
      <View style={[styles.sectionIcon, { backgroundColor: t.colors.primarySoft }]}>
        <Icon name={icon} size={20} color={t.colors.primary} />
      </View>
      <View style={styles.flex}>{children}</View>
    </View>
  );
}

function toneColors(t: ReturnType<typeof useTheme>, tone: SummaryTone): [string, string] {
  switch (tone) {
    case 'ok':
      return [t.colors.ok, t.colors.okSoft];
    case 'warn':
      return [t.colors.warn, t.colors.warnSoft];
    case 'danger':
      return [t.colors.danger, t.colors.dangerSoft];
    default:
      return [t.colors.muted, t.colors.surfaceAlt];
  }
}

/**
 * One row of the summary: icon, name and a status pill with a word (never color alone). When
 * something is missing the pill is a button that asks again or opens the phone's Settings.
 */
export function SummaryRow({
  icon,
  title,
  status,
  busy,
  onFix,
}: {
  icon: IconName;
  title: string;
  status: SummaryStatus;
  busy: boolean;
  onFix: () => void;
}) {
  const t = useTheme();
  const [fg, bg] = toneColors(t, status.tone);
  const pill = (
    <View style={[styles.pill, { backgroundColor: bg }]}>
      <Icon
        name={
          status.tone === 'ok'
            ? 'checkmark-circle'
            : status.action === 'settings'
              ? 'open-outline'
              : 'alert-circle'
        }
        size={14}
        color={fg}
      />
      <Text variant="label" color={fg} style={styles.pillText} maxFontSizeMultiplier={1.3}>
        {status.label}
      </Text>
    </View>
  );
  return (
    <View style={styles.row}>
      <View style={[styles.rowIcon, { backgroundColor: t.colors.primarySoft }]}>
        <Icon name={icon} size={18} color={t.colors.primary} />
      </View>
      <Text variant="label" style={styles.flex}>
        {title}
      </Text>
      {status.action ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${title}: ${status.label}`}
          accessibilityHint={
            status.action === 'settings'
              ? 'Abre los Ajustes del teléfono'
              : 'Muestra el aviso del sistema'
          }
          accessibilityState={{ busy }}
          disabled={busy}
          hitSlop={8}
          onPress={() => {
            haptics.tap();
            onFix();
          }}
          style={({ pressed }) => [pressed && styles.pressed, busy && styles.busy]}
        >
          {pill}
        </Pressable>
      ) : (
        <View accessible accessibilityLabel={`${title}: ${status.label}`}>
          {pill}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  hero: { width: 300, height: 250, alignItems: 'center', justifyContent: 'center' },
  glow: { position: 'absolute', width: 280, height: 280, borderRadius: 140 },
  glowInner: { position: 'absolute', width: 190, height: 190, borderRadius: 95 },
  plane: {
    position: 'absolute',
    bottom: 18,
    width: 250,
    height: 150,
    borderRadius: 28,
    borderWidth: 1,
    overflow: 'hidden',
    transform: [{ perspective: 600 }, { rotateX: '52deg' }],
  },
  vLine: { position: 'absolute', top: 0, bottom: 0, width: 1 },
  hLine: { position: 'absolute', left: 0, right: 0, height: 1 },
  road: {
    position: 'absolute',
    left: -20,
    right: -20,
    top: '58%',
    height: 10,
    transform: [{ rotate: '-14deg' }],
  },
  road2: {
    position: 'absolute',
    top: -20,
    bottom: -20,
    left: '62%',
    width: 8,
    transform: [{ rotate: '18deg' }],
  },
  park: { position: 'absolute', left: '12%', top: '12%', width: 56, height: 36, borderRadius: 10 },
  smallPin: { position: 'absolute' },
  orbit: {
    position: 'absolute',
    top: 78,
    width: 172,
    height: 46,
    borderRadius: 86,
    borderWidth: 2.5,
    transform: [{ rotate: '-12deg' }],
  },
  bigPin: { position: 'absolute', top: 22, alignItems: 'center' },
  pinHead: {
    width: 108,
    height: 108,
    borderRadius: 54,
    borderWidth: 6,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOpacity: 0.45,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
  pinTail: {
    width: 0,
    height: 0,
    marginTop: -4,
    borderLeftWidth: 14,
    borderRightWidth: 14,
    borderTopWidth: 22,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
  },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: spacing.sm },
  dot: { width: 8, height: 8, borderRadius: 4 },
  dotActive: { width: 26 },
  sections: { gap: spacing.sm + 2 },
  section: {
    flexDirection: 'row',
    gap: spacing.sm + 4,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
  sectionIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 4,
    minHeight: 56,
    paddingVertical: spacing.xs,
  },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    minHeight: 30,
    borderRadius: radius.pill,
  },
  pillText: { fontFamily: fontFamily.semibold },
  pressed: { opacity: 0.75 },
  busy: { opacity: 0.5 },
});
