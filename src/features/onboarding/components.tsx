import { Pressable, StyleSheet, View } from 'react-native';

import { ManufacturerSteps } from '@/features/permissions/components';
import type { PermissionEntry } from '@/permissions/catalog';
import { currentPlatform } from '@/permissions/system';
import { GlyphIcon, Icon, type IconName, Text } from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { fontFamily, radius, spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

import type { SummaryStatus, SummaryTone } from './flow';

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
      <GlyphIcon
        name={icon}
        size={20}
        color={t.colors.primary}
        bg={t.colors.primarySoft}
        style={styles.sectionIcon}
      />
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
  // Granted needs no words: a green check is enough and leaves room for the name.
  const done = status.tone === 'ok' && !status.action;
  const pill = done ? (
    <Icon name="checkmark-circle" size={22} color={fg} plain />
  ) : (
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
        plain
      />
      <Text variant="label" color={fg} style={styles.pillText} maxFontSizeMultiplier={1.3}>
        {status.label}
      </Text>
    </View>
  );
  return (
    <View style={styles.row}>
      <GlyphIcon
        name={icon}
        size={18}
        color={t.colors.primary}
        bg={t.colors.primarySoft}
        style={styles.rowIcon}
      />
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
