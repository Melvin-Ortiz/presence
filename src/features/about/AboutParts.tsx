// Building blocks of Ajustes › Acerca de (docs spec "Rediseño Acerca de").
import { useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { type Release, releaseDate } from '@/lib/changelog';
import { BrandMark } from '@/ui/BrandMark';
import { withAlpha } from '@/ui/color';
import { Badge, Button, Divider, Icon, Text, type IconName } from '@/ui/components';
import { GroundHalo } from '@/ui/Halo';
import { haptics } from '@/ui/haptics';
import { IdentityHeader } from '@/ui/IdentityHeader';
import { radius, spacing } from '@/ui/theme';
import { makeStyles, useTheme } from '@/ui/ThemeProvider';

import type { UpdateView } from './update-state';

// ---------------------------------------------------------------- hero

export function AboutHero({
  version,
  verified,
  onPressChangelog,
  bleed,
}: {
  version: string;
  verified: boolean;
  onPressChangelog: () => void;
  bleed?: number;
}) {
  const t = useTheme();
  const { width } = useWindowDimensions();
  const logo = width < 380 ? 72 : 88;
  return (
    <IdentityHeader bleed={bleed} art={false}>
      <View style={styles.heroRow}>
        {/* The logo stands on location waves: centered under it, seen in perspective. */}
        <View style={[styles.logoStack, { width: logo * 1.5 }]}>
          <GroundHalo
            width={logo * 1.5}
            color={t.colors.primary}
            style={[styles.logoGround, { top: logo * 0.72 }]}
          />
          <View style={[styles.logoHalo, { shadowColor: t.colors.primary }]}>
            <BrandMark size={logo} />
          </View>
        </View>
        <View style={styles.heroText}>
          <Text variant="display" accessibilityRole="header" style={styles.brand}>
            Presence
          </Text>
          <Text tone="muted">
            Tu ubicación y tus conversaciones, con las personas que más importan.
          </Text>
        </View>
      </View>
      <View style={styles.heroMeta}>
        <View
          style={[
            styles.versionPill,
            { backgroundColor: withAlpha(t.colors.surface, t.scheme === 'dark' ? 0.8 : 0.92) },
          ]}
        >
          <Icon
            name={verified ? 'checkmark-circle' : 'information-circle-outline'}
            size={16}
            color={verified ? t.colors.ok : t.colors.muted}
          />
          <Text variant="label">{`Versión ${version}`}</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            haptics.tap();
            onPressChangelog();
          }}
          hitSlop={8}
          style={({ pressed }) => [styles.link, pressed && styles.pressed]}
        >
          <Text variant="label" color={t.colors.primary}>
            Ver novedades
          </Text>
          <Icon name="arrow-down" size={14} color={t.colors.primary} />
        </Pressable>
      </View>
    </IdentityHeader>
  );
}

// ---------------------------------------------------------------- values

const VALUES: { icon: IconName; title: string; text: string }[] = [
  {
    icon: 'lock-closed-outline',
    title: 'Privacidad primero',
    text: 'Tú decides cuándo compartir.',
  },
  { icon: 'locate-outline', title: 'En tiempo real', text: 'Mantén tu círculo al tanto.' },
  {
    icon: 'heart-outline',
    title: 'Gratis y sin anuncios',
    text: 'Sin publicidad ni interrupciones.',
  },
];

/** Three columns when each one has room; stacked rows on narrow screens or large text. */
export function ValuesSection() {
  const t = useTheme();
  const s = useStyles();
  const { width, fontScale } = useWindowDimensions();
  const columns = (width - 32 - 24) / 3 >= 108 && fontScale <= 1.1;
  return (
    <View style={[s.card, columns ? styles.valuesCols : styles.valuesRows]}>
      {VALUES.map((v, i) => (
        <View
          key={v.title}
          accessible
          accessibilityLabel={`${v.title}. ${v.text}`}
          style={[
            columns ? styles.valueCol : styles.valueRow,
            i > 0 &&
              columns && {
                borderLeftWidth: StyleSheet.hairlineWidth,
                borderLeftColor: t.colors.border,
              },
          ]}
        >
          <View style={[styles.valueIcon, { backgroundColor: t.colors.primarySoft }]}>
            <Icon name={v.icon} size={20} color={t.colors.primary} />
          </View>
          <View style={columns ? styles.valueTextCol : styles.flex}>
            <Text variant="bodyStrong" align={columns ? 'center' : undefined}>
              {v.title}
            </Text>
            <Text variant="caption" tone="muted" align={columns ? 'center' : undefined}>
              {v.text}
            </Text>
          </View>
        </View>
      ))}
    </View>
  );
}

// ---------------------------------------------------------------- updates

const TONE_ICON: Record<UpdateView['tone'], IconName> = {
  ok: 'checkmark-circle',
  primary: 'sparkles',
  warn: 'cloud-offline-outline',
  danger: 'alert-circle',
  muted: 'sync',
};

export function UpdateStatusCard({
  view,
  running,
  lastChecked,
  notes,
  onAction,
  onHowItWorks,
}: {
  view: UpdateView;
  /** "2.2.0 · actualización del 8 dic". */
  running: string;
  lastChecked: string | null;
  /** What an available update brings, when its manifest carries notes. */
  notes: Release | null;
  onAction: () => void;
  onHowItWorks: () => void;
}) {
  const t = useTheme();
  const s = useStyles();
  const badgeTone = view.tone === 'muted' ? 'neutral' : view.tone;
  return (
    <View style={s.card}>
      <View style={styles.updHead}>
        <View style={[styles.updIcon, { backgroundColor: t.colors.primarySoft }]}>
          <Icon name="cloud-download-outline" size={22} color={t.colors.primary} />
        </View>
        <View style={styles.flex}>
          <Text variant="subheading">Actualizaciones</Text>
          <Text variant="caption" tone="subtle">
            {running}
          </Text>
        </View>
      </View>
      <Animated.View
        key={view.badge + view.message}
        entering={FadeIn.duration(180)}
        style={styles.updState}
        accessibilityLiveRegion="polite"
      >
        <Badge label={view.badge} tone={badgeTone} icon={TONE_ICON[view.tone]} />
        <Text>{view.message}</Text>
        {notes && view.badge === 'Nueva versión' ? (
          <View style={[styles.notes, { backgroundColor: t.colors.surfaceAlt }]}>
            <Text variant="bodyStrong">{`${notes.id} · ${notes.title}`}</Text>
            {notes.changes.slice(0, 3).map((c) => (
              <Text key={c} variant="caption" tone="muted">
                {`• ${c}`}
              </Text>
            ))}
          </View>
        ) : null}
        {lastChecked ? (
          <Text variant="caption" tone="subtle">
            {`Última comprobación: ${lastChecked}`}
          </Text>
        ) : null}
      </Animated.View>
      {view.action ? (
        <Button
          label={view.action.label}
          icon={
            view.action.kind === 'install'
              ? 'refresh'
              : view.action.kind === 'download'
                ? 'download-outline'
                : view.action.kind === 'retry'
                  ? 'reload'
                  : 'search'
          }
          variant={
            view.action.kind === 'check' && view.badge === 'Estás al día' ? 'secondary' : 'primary'
          }
          loading={view.busy}
          onPress={onAction}
        />
      ) : null}
      <Text variant="caption" tone="muted">
        Las mejoras compatibles llegan automáticamente. Algunas actualizaciones requieren instalar
        una nueva versión.
      </Text>
      <Pressable
        accessibilityRole="button"
        onPress={() => {
          haptics.tap();
          onHowItWorks();
        }}
        style={({ pressed }) => [styles.link, styles.minTouch, pressed && styles.pressed]}
      >
        <Icon name="help-circle-outline" size={16} color={t.colors.primary} />
        <Text variant="label" color={t.colors.primary}>
          ¿Cómo funcionan las actualizaciones?
        </Text>
      </Pressable>
    </View>
  );
}

// ---------------------------------------------------------------- highlights

export function ReleaseHighlights({
  release,
  isNew,
  onViewAll,
}: {
  release: Release | undefined;
  isNew: boolean;
  onViewAll: () => void;
}) {
  const t = useTheme();
  const s = useStyles();
  if (!release) {
    return (
      <View style={s.card}>
        <Text tone="muted">Todavía no hay novedades publicadas.</Text>
      </View>
    );
  }
  const shown = release.changes.slice(0, 4);
  return (
    <View style={s.card}>
      <View style={styles.hlHead}>
        <Badge label={release.title} tone="primary" icon="sparkles" />
        {isNew ? <Badge label="Nuevo" tone="ok" /> : null}
      </View>
      <Text variant="caption" tone="subtle">
        {`Versión ${release.id} · ${releaseDate(release.date)}`}
      </Text>
      {shown.map((c, i) => (
        <View key={c}>
          {i > 0 ? <Divider /> : null}
          <View style={styles.hlRow}>
            <View style={[styles.hlDot, { backgroundColor: t.colors.primarySoft }]}>
              <Icon name="checkmark" size={14} color={t.colors.primary} />
            </View>
            <Text style={styles.flex}>{c}</Text>
          </View>
        </View>
      ))}
      {release.changes.length > shown.length ? (
        <Text variant="caption" tone="subtle">
          {release.changes.length - shown.length === 1
            ? 'Y 1 cambio más.'
            : `Y ${release.changes.length - shown.length} cambios más.`}
        </Text>
      ) : null}
      <Pressable
        accessibilityRole="button"
        onPress={() => {
          haptics.tap();
          onViewAll();
        }}
        style={({ pressed }) => [styles.link, styles.minTouch, pressed && styles.pressed]}
      >
        <Text variant="label" color={t.colors.primary}>
          Ver historial completo
        </Text>
        <Icon name="chevron-forward" size={16} color={t.colors.primary} />
      </Pressable>
    </View>
  );
}

// ---------------------------------------------------------------- history

export function VersionHistoryRow({
  release,
  current,
  onPress,
}: {
  release: Release;
  current: boolean;
  onPress: () => void;
}) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Versión ${release.id}${current ? ', actual' : ''}. ${release.title}. ${releaseDate(release.date)}`}
      onPress={() => {
        haptics.tap();
        onPress();
      }}
      style={({ pressed }) => [styles.vRow, pressed && { backgroundColor: t.colors.surfaceAlt }]}
    >
      <View style={styles.flex}>
        <View style={styles.vTitle}>
          <Text variant="bodyStrong">{release.id}</Text>
          {current ? <Badge label="Actual" tone="ok" /> : null}
          <Text variant="caption" tone="subtle">
            {releaseDate(release.date)}
          </Text>
        </View>
        <Text tone="muted" numberOfLines={3}>
          {release.title}
        </Text>
      </View>
      <Icon name="chevron-forward-outline" size={20} color={t.colors.subtle} />
    </Pressable>
  );
}

/** Section title with an icon, like Ajustes. */
export function AboutSectionTitle({ title, icon }: { title: string; icon: IconName }) {
  const t = useTheme();
  return (
    <View style={styles.secTitle} accessibilityRole="header">
      <Icon name={icon} size={18} color={t.colors.primary} />
      <Text variant="subheading">{title}</Text>
    </View>
  );
}

/** Simple collapsible list used by Help: question, answer, optional action. */
export function Faq({
  q,
  a,
  action,
}: {
  q: string;
  a: string;
  action?: { label: string; onPress: () => void };
}) {
  const t = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => {
          haptics.tap();
          setOpen((o) => !o);
        }}
        style={({ pressed }) => [styles.vRow, pressed && { backgroundColor: t.colors.surfaceAlt }]}
      >
        <Text variant="bodyStrong" style={styles.flex}>
          {q}
        </Text>
        <Icon name={open ? 'chevron-up' : 'chevron-down'} size={18} color={t.colors.subtle} />
      </Pressable>
      {open ? (
        <Animated.View entering={FadeIn.duration(200)} style={styles.faqBody}>
          <Text tone="muted">{a}</Text>
          {action ? (
            <Button
              label={action.label}
              size="sm"
              variant="secondary"
              fullWidth={false}
              onPress={action.onPress}
            />
          ) : null}
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  pressed: { opacity: 0.7 },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  logoStack: { alignItems: 'center', paddingBottom: spacing.sm },
  logoGround: { position: 'absolute' },
  logoHalo: {
    shadowOpacity: 0.35,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
  },
  heroText: { flex: 1, gap: 4 },
  brand: { fontSize: 34, lineHeight: 40 },
  heroMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.md,
  },
  versionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  link: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  minTouch: { minHeight: 44 },
  valuesCols: { flexDirection: 'row', paddingVertical: spacing.md, paddingHorizontal: 0 },
  valuesRows: { gap: spacing.md },
  valueCol: { flex: 1, alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.sm },
  valueRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  valueTextCol: { alignItems: 'center', gap: 2 },
  valueIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  updHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm + 4 },
  updIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  updState: { gap: spacing.sm, alignItems: 'flex-start' },
  notes: { alignSelf: 'stretch', gap: 4, padding: spacing.sm + 4, borderRadius: radius.md },
  hlHead: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  hlRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm + 4,
    paddingVertical: spacing.sm,
  },
  hlDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  vRow: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
  },
  vTitle: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.sm },
  secTitle: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginLeft: 2 },
  faqBody: {
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
    alignItems: 'flex-start',
  },
});

const useStyles = makeStyles((t) => ({
  card: {
    gap: spacing.sm + 4,
    padding: spacing.md,
    borderRadius: radius.xl,
    backgroundColor: t.colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.colors.border,
    ...(t.scheme === 'light' ? t.shadows.sm : null),
  },
}));

/** Card wrapper for lists of rows (history, links), edge to edge inside. */
export function ListCard({ children }: { children: React.ReactNode }) {
  const t = useTheme();
  return (
    <View
      style={[
        {
          borderRadius: radius.xl,
          backgroundColor: t.colors.surface,
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: t.colors.border,
          overflow: 'hidden',
        },
        t.scheme === 'light' && t.shadows.sm,
      ]}
    >
      {children}
    </View>
  );
}
