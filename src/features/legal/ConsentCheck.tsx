// Copyright © 2026 Quisoft One. Todos los derechos reservados.
// "Acepto los Términos de Uso y la Política de Privacidad…" checkbox, never pre-checked.
// The document names open /legal/<slug>; the box toggles on the rest of the row.
import { router } from 'expo-router';
import { Pressable, Text as RNText, StyleSheet, View } from 'react-native';

import { LEGAL_VALUES, type LegalDocument } from '@/legal/documents';
import { Icon, Text } from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { radius, spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

export function ConsentCheck({
  checked,
  onChange,
  documents,
  error,
  disabled,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  documents: readonly LegalDocument[];
  error?: string | null;
  disabled?: boolean;
}) {
  const t = useTheme();
  const toggle = () => {
    if (disabled) return;
    haptics.tap();
    onChange(!checked);
  };
  const names = documents.map((d) => d.title);
  const label = `Acepto ${names.join(' y ')} y tengo al menos ${LEGAL_VALUES['EDAD_MÍNIMA']} años`;
  const border = error ? t.colors.danger : checked ? t.colors.primary : t.colors.border;

  return (
    <View style={styles.wrap}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked, disabled }}
        accessibilityLabel={label}
        accessibilityHint="Los nombres de los documentos abren su texto completo"
        onPress={toggle}
        hitSlop={4}
        style={({ pressed }) => [
          styles.row,
          { backgroundColor: t.colors.surface, borderColor: border },
          pressed && { backgroundColor: t.colors.surfaceAlt },
        ]}
      >
        <View
          style={[
            styles.box,
            checked
              ? { backgroundColor: t.colors.primary, borderColor: t.colors.primary }
              : { borderColor: error ? t.colors.danger : t.colors.subtle },
          ]}
        >
          {checked ? <Icon name="checkmark" size={16} color={t.colors.onPrimary} /> : null}
        </View>
        <RNText style={[t.typography.caption, styles.text, { color: t.colors.muted }]}>
          {'Acepto '}
          {documents.map((d, i) => (
            <RNText key={d.slug}>
              {i > 0 ? (i === documents.length - 1 ? ' y ' : ', ') : ''}
              <RNText
                accessibilityRole="link"
                suppressHighlighting={false}
                onPress={() => {
                  haptics.tap();
                  router.push({ pathname: '/legal/[doc]', params: { doc: d.slug } });
                }}
                style={{ color: t.colors.primary, fontFamily: t.typography.label.fontFamily }}
              >
                {d.title === 'Términos de Uso' ? 'los Términos de Uso' : `la ${d.title}`}
              </RNText>
            </RNText>
          ))}
          {`, y tengo al menos ${LEGAL_VALUES['EDAD_MÍNIMA']} años.`}
        </RNText>
      </Pressable>
      {error ? (
        <Text variant="caption" tone="danger" accessibilityRole="alert" style={styles.error}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.xs },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm + 4,
    padding: spacing.md - 2,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  box: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  text: { flex: 1, lineHeight: 20 },
  error: { paddingHorizontal: spacing.xs },
});
