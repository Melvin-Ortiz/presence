import { Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { groupByMonth, releaseStats, searchReleases } from '@/features/settings/release-history';
import { LATEST_RELEASE, RELEASES, releaseDate, type Release } from '@/lib/changelog';
import { EmptyState, Icon, Screen, Text } from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { HeaderArt, IdentityHeader, useIdentityHeaderOptions } from '@/ui/IdentityHeader';
import { SearchField } from '@/ui/SearchField';
import { Gem, Tile } from '@/ui/depth';
import { mix, withAlpha } from '@/ui/color';
import { radius, spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';
import { ChangeList } from '@/ui/UpdateSheet';

export default function Releases() {
  const t = useTheme();
  const headerOptions = useIdentityHeaderOptions();
  const { open: param } = useLocalSearchParams<{ open?: string }>();
  const [open, setOpen] = useState<string>(
    param && RELEASES.some((r) => r.id === param) ? param : (LATEST_RELEASE?.id ?? ''),
  );
  const [query, setQuery] = useState('');
  const searching = query.trim().length > 0;
  const results = useMemo(() => searchReleases(RELEASES, query), [query]);
  const groups = useMemo(() => groupByMonth(results), [results]);
  const stats = releaseStats(RELEASES);
  const latest = LATEST_RELEASE;

  return (
    <Screen>
      <Stack.Screen options={{ title: '', ...headerOptions }} />
      <IdentityHeader
        art={<HeaderArt name="headerSettings" />}
        bleed={spacing.lg}
        style={styles.header}
      >
        <View style={styles.heroText}>
          <Text variant="title" accessibilityRole="header">
            Versiones
          </Text>
          <Text tone="muted">Lo nuevo, paso a paso.</Text>
        </View>
      </IdentityHeader>

      {latest ? (
        <Tile style={[styles.card, styles.summary]}>
          <View style={styles.current}>
            <Gem color={t.colors.ok} size={42} round>
              <Icon name="checkmark" size={22} color="#FFFFFF" />
            </Gem>
            <View style={styles.flex}>
              <Text variant="caption" color={t.colors.ok}>
                {`Tienes la ${latest.id}`}
              </Text>
              <Text variant="subheading" numberOfLines={1}>
                {latest.title}
              </Text>
            </View>
          </View>
          <View style={[styles.stats, { borderTopColor: t.colors.border }]}>
            <Stat value={String(stats.versions)} label="Versiones" />
            <Stat value={String(stats.changes)} label="Mejoras" divider />
            <Stat
              value={stats.since ? releaseDate(stats.since).replace(/ \d{4}$/, '') : '—'}
              label="Desde"
              divider
            />
          </View>
        </Tile>
      ) : null}

      <SearchField
        value={query}
        onChange={setQuery}
        placeholder="Busca un cambio"
        label="Buscar en las versiones"
      />

      {RELEASES.length === 0 ? (
        <EmptyState
          icon="sparkles-outline"
          title="Sin versiones aún"
          body="Aquí verás lo nuevo de cada versión."
        />
      ) : groups.length === 0 ? (
        <EmptyState
          icon="search-outline"
          illustration="emptySearch"
          title="Sin resultados"
          body={`Nada coincide con «${query.trim()}».`}
        />
      ) : (
        <>
          {searching ? (
            <Text variant="caption" tone="muted" style={styles.groupTitle}>
              {results.length === 1 ? '1 versión' : `${results.length} versiones`}
            </Text>
          ) : null}
          {groups.map((g) => (
            <View key={g.key} style={styles.group}>
              <Text
                variant="overline"
                tone="subtle"
                accessibilityRole="header"
                style={styles.groupTitle}
              >
                {g.label}
              </Text>
              <View>
                {g.releases.map((r, i) => (
                  <ReleaseNode
                    key={r.id}
                    release={r}
                    current={r.id === latest?.id}
                    expanded={searching || open === r.id}
                    last={i === g.releases.length - 1}
                    onToggle={() => setOpen(open === r.id ? '' : r.id)}
                  />
                ))}
              </View>
            </View>
          ))}
        </>
      )}
    </Screen>
  );
}

function Stat({ value, label, divider }: { value: string; label: string; divider?: boolean }) {
  const t = useTheme();
  return (
    <View
      accessible
      accessibilityLabel={`${label}: ${value}`}
      style={[
        styles.stat,
        divider && { borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: t.colors.border },
      ]}
    >
      <Text variant="subheading" numberOfLines={1}>
        {value}
      </Text>
      <Text variant="caption" tone="muted" numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

function ReleaseNode({
  release: r,
  current,
  expanded,
  last,
  onToggle,
}: {
  release: Release;
  current: boolean;
  expanded: boolean;
  last: boolean;
  onToggle: () => void;
}) {
  const t = useTheme();
  const count = r.changes.length;
  return (
    <View style={styles.node}>
      <View style={styles.rail}>
        <View
          style={[
            styles.dot,
            current
              ? { backgroundColor: t.colors.ok, borderColor: withAlpha(t.colors.ok, 0.25) }
              : { backgroundColor: t.colors.background, borderColor: t.colors.primary },
          ]}
        />
        {!last ? <View style={[styles.line, { backgroundColor: t.colors.border }]} /> : null}
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        accessibilityLabel={`Versión ${r.id}${current ? ', la tuya' : ''}. ${r.title}. ${releaseDate(r.date)}`}
        onPress={() => {
          haptics.tap();
          onToggle();
        }}
        style={styles.releaseSlot}
      >
        {({ pressed }) => (
          <Tile
            style={[styles.card, styles.release]}
            pressed={pressed}
            tint={
              current
                ? mix(t.colors.surface, t.colors.ok, t.scheme === 'light' ? 0.04 : 0.08)
                : undefined
            }
            borderColor={current ? t.colors.ok : undefined}
          >
            <View style={styles.head}>
              <View style={styles.flex}>
                <Text variant="bodyStrong" numberOfLines={2}>
                  {r.title}
                </Text>
                <Text variant="caption" tone="subtle" numberOfLines={1}>
                  {`${r.id} · ${releaseDate(r.date)} · ${count} ${count === 1 ? 'cambio' : 'cambios'}`}
                </Text>
              </View>
              <Icon
                name={expanded ? 'chevron-up' : 'chevron-down'}
                size={18}
                color={t.colors.subtle}
              />
            </View>
            {expanded ? <ChangeList release={r} /> : null}
          </Tile>
        )}
      </Pressable>
    </View>
  );
}

const DOT = 14;

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 2 },
  header: { marginTop: -spacing.lg },
  heroText: { gap: spacing.xs, maxWidth: '58%' },
  card: { borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  summary: { marginTop: -spacing.md },
  current: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 4,
    padding: spacing.md,
  },
  stats: { flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth },
  stat: { flex: 1, alignItems: 'center', paddingVertical: spacing.sm + 4, gap: 2 },
  group: { gap: spacing.sm },
  groupTitle: { paddingHorizontal: spacing.xs },
  node: { flexDirection: 'row', gap: spacing.sm + 2 },
  rail: { width: DOT, alignItems: 'center', paddingTop: spacing.md + 4 },
  dot: { width: DOT, height: DOT, borderRadius: DOT / 2, borderWidth: 3 },
  line: { width: 2, flex: 1, marginTop: 4, marginBottom: -spacing.md - 4 },
  releaseSlot: { flex: 1, marginBottom: spacing.sm },
  release: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
    gap: spacing.sm + 4,
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
