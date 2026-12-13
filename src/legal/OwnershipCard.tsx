// Copyright © 2026 Quisoft One. Todos los derechos reservados.
// "Presence es un producto de Quisoft One" card for Acerca de: name and version, owner,
// copyright, trademarks and the support / legal contact.
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { BrandMark } from '@/ui/BrandMark';
import { GlyphIcon, Icon, Text } from '@/ui/components';
import { Tile } from '@/ui/depth';
import { haptics } from '@/ui/haptics';
import { radius, spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

import { COMPANY, COPYRIGHT_YEAR, LEGAL_EMAIL, PRODUCT } from './documents';

export function OwnershipCard({ version }: { version: string }) {
  const t = useTheme();
  return (
    <Tile flat style={styles.card}>
      <View style={styles.top} accessible>
        <BrandMark size={44} />
        <View style={styles.flex}>
          <Text variant="subheading">{`${PRODUCT}™`}</Text>
          <Text variant="caption" tone="muted">
            {version ? `Versión ${version}` : 'Versión de desarrollo'}
          </Text>
        </View>
      </View>
      <View style={[styles.body, { borderTopColor: t.colors.border }]} accessible>
        <Text variant="bodyStrong">{`Un producto de ${COMPANY}`}</Text>
        <Text variant="caption" tone="muted">
          {`© ${COPYRIGHT_YEAR} ${COMPANY}.\nTodos los derechos reservados.`}
        </Text>
        <Text variant="caption" tone="muted">
          {`${PRODUCT}™ y ${COMPANY}™ son sus marcas.\nEl uso gratuito no transfiere derechos.`}
        </Text>
      </View>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={`Contacto y soporte: ${LEGAL_EMAIL}`}
        onPress={() => {
          haptics.tap();
          Linking.openURL(`mailto:${LEGAL_EMAIL}`).catch(() => {});
        }}
        style={({ pressed }) => [
          styles.contact,
          { borderTopColor: t.colors.border },
          pressed && { backgroundColor: t.colors.surfaceAlt },
        ]}
      >
        <GlyphIcon
          name="mail-outline"
          size={18}
          color={t.colors.primary}
          bg={t.colors.primarySoft}
          style={styles.icon}
        />
        <View style={styles.flex}>
          <Text variant="bodyStrong">Contacto y soporte</Text>
          <Text variant="caption" tone="muted" numberOfLines={1}>
            {LEGAL_EMAIL}
          </Text>
        </View>
        <Icon name="open-outline" size={16} color={t.colors.subtle} />
      </Pressable>
    </Tile>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  flex: { flex: 1, gap: 2 },
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm + 4, padding: spacing.md },
  body: {
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  contact: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 4,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  icon: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
