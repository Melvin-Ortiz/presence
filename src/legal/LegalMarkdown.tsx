// Copyright © 2026 Quisoft One. Todos los derechos reservados.
// Renders a legal document (src/legal/markdown.ts) with the app's type scale. Pending
// {PLACEHOLDERS} are highlighted so an unfinished template is obvious at a glance.
import { useMemo } from 'react';
import { StyleSheet, Text as RNText, View, type LayoutChangeEvent } from 'react-native';

import { Text } from '@/ui/components';
import { radius, spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

import { blockText, parseMarkdown, type Span } from './markdown';

function Spans({ spans }: { spans: Span[] }) {
  const t = useTheme();
  return (
    <>
      {spans.map((s, i) => (
        <RNText
          key={i}
          style={[
            s.bold && { fontFamily: t.typography.bodyStrong.fontFamily, color: t.colors.text },
            s.placeholder && {
              backgroundColor: t.colors.warnSoft,
              color: t.colors.warn,
              fontFamily: t.typography.bodyStrong.fontFamily,
            },
          ]}
        >
          {s.text}
        </RNText>
      ))}
    </>
  );
}

export function LegalMarkdown({
  markdown,
  onSectionLayout,
}: {
  markdown: string;
  /** Called with each "##" section's index and its y offset inside this view. */
  onSectionLayout?: (index: number, y: number) => void;
}) {
  const t = useTheme();
  const blocks = useMemo(() => parseMarkdown(markdown), [markdown]);
  let section = -1;
  return (
    <View style={styles.wrap}>
      {blocks.map((b, i) => {
        if (b.type === 'hr') {
          return <View key={i} style={[styles.hr, { backgroundColor: t.colors.divider }]} />;
        }
        if (b.type === 'h1' || b.type === 'h2') {
          const index = ++section;
          return (
            <View
              key={i}
              style={[styles.h2, i === 0 && styles.first]}
              onLayout={
                onSectionLayout
                  ? (e: LayoutChangeEvent) => onSectionLayout(index, e.nativeEvent.layout.y)
                  : undefined
              }
            >
              <Text variant="heading" accessibilityRole="header">
                <Spans spans={b.spans} />
              </Text>
            </View>
          );
        }
        if (b.type === 'h3') {
          return (
            <Text key={i} variant="subheading" accessibilityRole="header" style={styles.h3}>
              <Spans spans={b.spans} />
            </Text>
          );
        }
        if (b.type === 'li') {
          return (
            <View key={i} style={styles.li} accessible accessibilityLabel={blockText(b)}>
              <View style={[styles.bullet, { backgroundColor: t.colors.primary }]} />
              <Text tone="muted" style={styles.flex}>
                <Spans spans={b.spans} />
              </Text>
            </View>
          );
        }
        return (
          <Text key={i} tone="muted">
            <Spans spans={b.spans} />
          </Text>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.sm },
  flex: { flex: 1 },
  first: { marginTop: 0 },
  h2: { marginTop: spacing.lg },
  h3: { marginTop: spacing.sm },
  li: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm + 2, paddingLeft: 2 },
  bullet: { width: 6, height: 6, borderRadius: radius.pill, marginTop: 9 },
  hr: { height: StyleSheet.hairlineWidth, marginVertical: spacing.md },
});
