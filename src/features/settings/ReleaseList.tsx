import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { LATEST_RELEASE, type Release, releaseDate } from '@/lib/changelog';
import { Divider, Icon, Text } from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { radius, spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';
import { ChangeList } from '@/ui/UpdateSheet';

/** Accordion of releases; the current one (or `initialOpen`) starts open. */
export function ReleaseList({
  releases,
  initialOpen = LATEST_RELEASE.id,
}: {
  releases: readonly Release[];
  /** Release expanded at first; the current one by default. */
  initialOpen?: string;
}) {
  const t = useTheme();
  const [open, setOpen] = useState<string>(initialOpen);
  return (
    <>
      {releases.map((r, i) => {
        const expanded = open === r.id;
        const current = r.id === LATEST_RELEASE.id;
        return (
          <View key={r.id}>
            {i > 0 ? <Divider inset={16} /> : null}
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded }}
              accessibilityLabel={`${r.title}, ${releaseDate(r.date)}`}
              onPress={() => {
                haptics.tap();
                setOpen(expanded ? '' : r.id);
              }}
              style={({ pressed }) => [styles.release, pressed && { opacity: 0.8 }]}
            >
              <View style={styles.head}>
                <View style={styles.flex}>
                  <View style={styles.title}>
                    <Text variant="bodyStrong" style={styles.shrink}>
                      {r.title}
                    </Text>
                    {current ? (
                      <View style={[styles.current, { backgroundColor: t.colors.okSoft }]}>
                        <Text variant="caption" color={t.colors.ok}>
                          Actual
                        </Text>
                      </View>
                    ) : null}
                  </View>
                  <Text variant="caption" tone="subtle">
                    {`${r.id} · ${releaseDate(r.date)} · ${r.changes.length} ${
                      r.changes.length === 1 ? 'cambio' : 'cambios'
                    }`}
                  </Text>
                </View>
                <Icon
                  name={expanded ? 'chevron-up' : 'chevron-down'}
                  size={18}
                  color={t.colors.subtle}
                />
              </View>
              {expanded ? <ChangeList release={r} /> : null}
            </Pressable>
          </View>
        );
      })}
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  shrink: { flexShrink: 1 },
  release: { paddingVertical: spacing.sm + 4, paddingHorizontal: spacing.md, gap: spacing.sm + 4 },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  title: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  current: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.pill },
});
