// Copyright © 2026 Quisoft One. Todos los derechos reservados.
// /legal/<slug>: one legal document with its version, a tappable index of sections,
// "Descargar" and a link to the next document. Readable without a session.
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useMemo, useRef, useState, type ComponentRef } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CopyrightFooter } from '@/legal/CopyrightFooter';
import {
  EFFECTIVE_DATE,
  LEGAL_DOCUMENTS,
  documentBody,
  documentFileName,
  documentMarkdown,
  legalDocument,
  pendingPlaceholders,
} from '@/legal/documents';
import { downloadMarkdown } from '@/legal/download';
import { LegalMarkdown } from '@/legal/LegalMarkdown';
import { blockText, parseMarkdown } from '@/legal/markdown';
import { Button, EmptyState, Icon, IconButton, Text } from '@/ui/components';
import { Gem, Tile } from '@/ui/depth';
import { haptics } from '@/ui/haptics';
import { identityTopColor, useIdentityHeaderOptions } from '@/ui/IdentityHeader';
import { mix } from '@/ui/color';
import { radius, spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

export default function LegalDocumentScreen() {
  const t = useTheme();
  const headerOptions = useIdentityHeaderOptions();
  const { doc: slug } = useLocalSearchParams<{ doc: string }>();
  const doc = legalDocument(String(slug));
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const bodyY = useRef(0);
  const sectionY = useRef<number[]>([]);
  const [showIndex, setShowIndex] = useState(false);
  const [busy, setBusy] = useState(false);

  const body = useMemo(() => (doc ? documentBody(doc) : ''), [doc]);
  const sections = useMemo(
    () =>
      parseMarkdown(body)
        .filter((b) => b.type === 'h2')
        .map(blockText),
    [body],
  );
  const pending = useMemo(() => pendingPlaceholders(`${EFFECTIVE_DATE} ${body}`), [body]);

  if (!doc) {
    return (
      <SafeAreaView style={[styles.flex, { backgroundColor: t.colors.background }]}>
        <Stack.Screen options={{ title: 'Documento' }} />
        <EmptyState
          illustration="errorGeneric"
          title="Documento no encontrado"
          body="Puede que el enlace haya cambiado."
          action={<Button label="Ver documentos" onPress={() => router.replace('/legal')} />}
        />
      </SafeAreaView>
    );
  }

  const index = LEGAL_DOCUMENTS.indexOf(doc);
  const next = LEGAL_DOCUMENTS[(index + 1) % LEGAL_DOCUMENTS.length];

  const download = async () => {
    haptics.tap();
    setBusy(true);
    try {
      const result = await downloadMarkdown(
        documentFileName(doc),
        doc.title,
        documentMarkdown(doc),
      );
      if (result !== 'dismissed') haptics.success();
    } catch {
      haptics.warning();
    } finally {
      setBusy(false);
    }
  };

  const jumpTo = (i: number) => {
    haptics.tap();
    const y = sectionY.current[i];
    if (y !== undefined) {
      scroll.current?.scrollTo({ y: Math.max(0, bodyY.current + y - spacing.md), animated: true });
    }
  };

  return (
    <SafeAreaView
      style={[styles.flex, { backgroundColor: t.colors.background }]}
      edges={['bottom', 'left', 'right']}
    >
      <Stack.Screen
        options={{
          title: '',
          ...headerOptions,
          headerRight: () => (
            <IconButton
              icon="download-outline"
              label={`Descargar ${doc.title}`}
              onPress={download}
              size={40}
              floating
            />
          ),
        }}
      />
      <ScrollView ref={scroll} contentContainerStyle={styles.content}>
        <View
          style={[
            styles.hero,
            { backgroundColor: identityTopColor(t), borderBottomColor: t.colors.border },
          ]}
        >
          <View style={styles.heroRow}>
            <Gem color={t.colors.primary} size={48}>
              <Icon name={doc.icon} size={24} color="#FFFFFF" />
            </Gem>
            <View style={styles.flexGap}>
              <Text variant="title" accessibilityRole="header">
                {doc.title}
              </Text>
            </View>
          </View>
          <View style={styles.meta}>
            <View
              style={[
                styles.chip,
                { backgroundColor: mix(t.colors.surface, t.colors.primary, 0.1) },
              ]}
            >
              <Text variant="caption" tone="primary">{`Versión ${doc.version}`}</Text>
            </View>
            <View style={[styles.chip, { backgroundColor: t.colors.surface }]}>
              <Text variant="caption" tone="muted">
                {pending.includes(EFFECTIVE_DATE)
                  ? 'Vigencia por definir'
                  : `Vigente desde ${EFFECTIVE_DATE}`}
              </Text>
            </View>
            {doc.required ? (
              <View style={[styles.chip, { backgroundColor: t.colors.surface }]}>
                <Text variant="caption" tone="muted">
                  Requiere aceptación
                </Text>
              </View>
            ) : null}
          </View>
        </View>

        <View style={styles.inner}>
          {pending.length > 0 ? (
            <View
              accessible
              accessibilityRole="alert"
              style={[
                styles.notice,
                { backgroundColor: t.colors.warnSoft, borderColor: t.colors.warn },
              ]}
            >
              <Icon name="construct-outline" size={20} color={t.colors.warn} />
              <View style={styles.flexGap}>
                <Text variant="bodyStrong">Plantilla en revisión</Text>
                <Text variant="caption" tone="muted">
                  Los datos resaltados se completarán tras la revisión legal.
                </Text>
              </View>
            </View>
          ) : null}

          {sections.length > 2 ? (
            <Tile flat style={styles.card}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: showIndex }}
                onPress={() => {
                  haptics.tap();
                  setShowIndex((v) => !v);
                }}
                style={({ pressed }) => [
                  styles.indexHead,
                  pressed && { backgroundColor: t.colors.surfaceAlt },
                ]}
              >
                <Icon name="list-outline" size={18} color={t.colors.primary} />
                <Text variant="bodyStrong" style={styles.flex}>
                  {`En este documento · ${sections.length}`}
                </Text>
                <Icon
                  name={showIndex ? 'chevron-up' : 'chevron-down'}
                  size={16}
                  color={t.colors.subtle}
                />
              </Pressable>
              {showIndex
                ? sections.map((s, i) => (
                    <Pressable
                      key={s}
                      accessibilityRole="link"
                      onPress={() => jumpTo(i)}
                      style={({ pressed }) => [
                        styles.indexRow,
                        { borderTopColor: t.colors.border },
                        pressed && { backgroundColor: t.colors.surfaceAlt },
                      ]}
                    >
                      <Text tone="muted" numberOfLines={1} style={styles.flex}>
                        {s}
                      </Text>
                      <Icon name="arrow-down" size={14} color={t.colors.subtle} />
                    </Pressable>
                  ))
                : null}
            </Tile>
          ) : null}

          <View onLayout={(e) => (bodyY.current = e.nativeEvent.layout.y)}>
            <LegalMarkdown
              markdown={body}
              onSectionLayout={(i, y) => {
                sectionY.current[i] = y;
              }}
            />
          </View>

          <Button
            label="Descargar"
            icon="download-outline"
            variant="secondary"
            loading={busy}
            onPress={download}
          />

          <Tile style={styles.card}>
            <Pressable
              accessibilityRole="link"
              accessibilityLabel={`Siguiente: ${next.title}`}
              onPress={() => {
                haptics.tap();
                router.replace({ pathname: '/legal/[doc]', params: { doc: next.slug } });
              }}
              style={({ pressed }) => [
                styles.next,
                pressed && { backgroundColor: t.colors.surfaceAlt },
              ]}
            >
              <View style={[styles.rowIcon, { backgroundColor: t.colors.primarySoft }]}>
                <Icon name={next.icon} size={18} color={t.colors.primary} />
              </View>
              <View style={styles.flexGap}>
                <Text variant="caption" tone="subtle">
                  Siguiente
                </Text>
                <Text variant="bodyStrong" numberOfLines={1}>
                  {next.title}
                </Text>
              </View>
              <Icon name="chevron-forward" size={16} color={t.colors.subtle} />
            </Pressable>
          </Tile>

          <CopyrightFooter />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  flexGap: { flex: 1, gap: 2 },
  content: { paddingBottom: spacing.xl },
  hero: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
    gap: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  meta: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs + 2 },
  chip: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill },
  inner: { paddingHorizontal: spacing.lg, paddingTop: spacing.lg, gap: spacing.lg },
  notice: {
    flexDirection: 'row',
    gap: spacing.sm + 4,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
  card: { borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  indexHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 6,
  },
  indexRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  next: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 4,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
  },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
