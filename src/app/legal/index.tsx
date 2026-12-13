// Copyright © 2026 Quisoft One. Todos los derechos reservados.
// /legal: every legal document of Presence, readable without a session, plus "Descargar todos".
import { Stack, router } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import {
  ALL_DOCUMENTS_FILE,
  COMPANY,
  LEGAL_DOCUMENTS,
  LEGAL_EMAIL,
  allDocumentsMarkdown,
} from '@/legal/documents';
import { downloadMarkdown } from '@/legal/download';
import { CopyrightFooter } from '@/legal/CopyrightFooter';
import { Button, GlyphIcon, Icon, Screen, Text } from '@/ui/components';
import { Gem, Tile } from '@/ui/depth';
import { haptics } from '@/ui/haptics';
import { HeaderArt, IdentityHeader, useIdentityHeaderOptions } from '@/ui/IdentityHeader';
import { radius, spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

export default function LegalIndex() {
  const t = useTheme();
  const headerOptions = useIdentityHeaderOptions();
  const [busy, setBusy] = useState(false);

  const downloadAll = async () => {
    haptics.tap();
    setBusy(true);
    try {
      const result = await downloadMarkdown(
        ALL_DOCUMENTS_FILE,
        'Documentos legales de Presence',
        allDocumentsMarkdown(),
      );
      if (result !== 'dismissed') haptics.success();
    } catch {
      haptics.warning();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: '', ...headerOptions }} />
      <IdentityHeader
        art={<HeaderArt name="headerTerms" />}
        bleed={spacing.lg}
        style={styles.header}
      >
        <View style={styles.heroText}>
          <Text variant="title" accessibilityRole="header">
            Legal
          </Text>
          <Text tone="muted">Todo, por escrito.</Text>
        </View>
      </IdentityHeader>

      <Tile flat style={[styles.card, styles.owner]}>
        <Gem color={t.colors.primary} size={42} round>
          <Icon name="business-outline" size={20} color="#FFFFFF" />
        </Gem>
        <View style={styles.flex}>
          <Text variant="bodyStrong">{`Presence es de ${COMPANY}`}</Text>
          <Text variant="caption" tone="muted">
            Gratis, sin anuncios y sin rastreadores.
          </Text>
        </View>
      </Tile>

      <View style={styles.group}>
        <Text variant="overline" tone="subtle" accessibilityRole="header" style={styles.groupTitle}>
          Documentos
        </Text>
        <Tile style={styles.card}>
          {LEGAL_DOCUMENTS.map((d, i) => (
            <Pressable
              key={d.slug}
              accessibilityRole="link"
              accessibilityLabel={`${d.title}. ${d.summary}. Versión ${d.version}`}
              onPress={() => {
                haptics.tap();
                router.push({ pathname: '/legal/[doc]', params: { doc: d.slug } });
              }}
              style={({ pressed }) => [
                styles.row,
                i > 0 && {
                  borderTopWidth: StyleSheet.hairlineWidth,
                  borderTopColor: t.colors.border,
                },
                pressed && { backgroundColor: t.colors.surfaceAlt },
              ]}
            >
              <GlyphIcon
                name={d.icon}
                size={18}
                color={t.colors.primary}
                bg={t.colors.primarySoft}
                style={styles.rowIcon}
              />
              <View style={styles.flex}>
                <Text variant="bodyStrong" numberOfLines={1}>
                  {d.title}
                </Text>
                <Text variant="caption" tone="muted" numberOfLines={1}>
                  {d.summary}
                </Text>
              </View>
              <Icon name="chevron-forward" size={16} color={t.colors.subtle} />
            </Pressable>
          ))}
        </Tile>
      </View>

      <View style={styles.group}>
        <Text variant="overline" tone="subtle" accessibilityRole="header" style={styles.groupTitle}>
          Más
        </Text>
        <Tile style={styles.card}>
          <Pressable
            accessibilityRole="link"
            onPress={() => {
              haptics.tap();
              router.push('/legal/licencias');
            }}
            style={({ pressed }) => [
              styles.row,
              pressed && { backgroundColor: t.colors.surfaceAlt },
            ]}
          >
            <GlyphIcon
              name="code-slash-outline"
              size={18}
              color={t.colors.primary}
              bg={t.colors.primarySoft}
              style={styles.rowIcon}
            />
            <View style={styles.flex}>
              <Text variant="bodyStrong" numberOfLines={1}>
                Licencias de terceros
              </Text>
              <Text variant="caption" tone="muted" numberOfLines={1}>
                El código libre que usamos.
              </Text>
            </View>
            <Icon name="chevron-forward" size={16} color={t.colors.subtle} />
          </Pressable>
          <Pressable
            accessibilityRole="link"
            accessibilityLabel={`Escribir a ${LEGAL_EMAIL}`}
            onPress={() => {
              haptics.tap();
              Linking.openURL(`mailto:${LEGAL_EMAIL}`).catch(() => {});
            }}
            style={({ pressed }) => [
              styles.row,
              { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.colors.border },
              pressed && { backgroundColor: t.colors.surfaceAlt },
            ]}
          >
            <GlyphIcon
              name="mail-outline"
              size={18}
              color={t.colors.primary}
              bg={t.colors.primarySoft}
              style={styles.rowIcon}
            />
            <View style={styles.flex}>
              <Text variant="bodyStrong" numberOfLines={1}>
                Contacto legal
              </Text>
              <Text variant="caption" tone="muted" numberOfLines={1}>
                {LEGAL_EMAIL}
              </Text>
            </View>
            <Icon name="open-outline" size={16} color={t.colors.subtle} plain />
          </Pressable>
        </Tile>
      </View>

      <Button
        label="Descargar todos"
        icon="download-outline"
        variant="secondary"
        loading={busy}
        onPress={downloadAll}
      />
      <Text variant="caption" tone="muted" align="center" style={styles.note}>
        Un solo archivo con los 8 documentos.
      </Text>

      <CopyrightFooter />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 2 },
  header: { marginTop: -spacing.lg },
  heroText: { gap: spacing.xs, maxWidth: '58%' },
  card: { borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  owner: {
    marginTop: -spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 4,
    padding: spacing.md,
  },
  group: { gap: spacing.sm },
  groupTitle: { paddingHorizontal: spacing.xs },
  row: {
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
  note: { marginTop: -spacing.sm },
});
