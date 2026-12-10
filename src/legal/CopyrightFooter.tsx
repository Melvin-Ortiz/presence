// Copyright © 2026 Quisoft One. Todos los derechos reservados.
// "Presence™ · Quisoft One™ / © 2026 Quisoft One. Todos los derechos reservados." with a link to
// /legal. Shown on sign-in, register, settings and the legal pages.
import { router } from 'expo-router';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Text } from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { spacing } from '@/ui/theme';

import { COMPANY, COPYRIGHT, PRODUCT } from './documents';

export function CopyrightFooter({
  link = false,
  style,
}: {
  /** Tapping opens /legal. */
  link?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const body = (
    <>
      <Text variant="caption" tone="subtle" align="center">
        {`${PRODUCT}™ es un producto de ${COMPANY}™`}
      </Text>
      <Text variant="caption" tone="subtle" align="center">
        {COPYRIGHT}
      </Text>
      {link ? (
        <Text variant="caption" tone="primary" align="center" style={styles.link}>
          Legal y privacidad
        </Text>
      ) : null}
    </>
  );
  if (!link) {
    return (
      <View accessible style={[styles.wrap, style]}>
        {body}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityHint="Abre los documentos legales"
      hitSlop={8}
      onPress={() => {
        haptics.tap();
        router.push('/legal');
      }}
      style={({ pressed }) => [styles.wrap, pressed && styles.pressed, style]}
    >
      {body}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingVertical: spacing.md, gap: 2 },
  link: { marginTop: spacing.xs },
  pressed: { opacity: 0.6 },
});
