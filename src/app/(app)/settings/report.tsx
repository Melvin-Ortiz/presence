import { onlineManager } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Share, StyleSheet, View } from 'react-native';

import { collectDiagnostics } from '@/features/about/collect';
import {
  buildProblemReport,
  buildReport,
  REPORT_CATEGORIES,
  type ReportCategory,
} from '@/features/about/diagnostics';
import { readSnapshot } from '@/permissions/system';
import { Button, Field, Screen, SwitchRow, Text } from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { radius, spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

export default function Report() {
  const t = useTheme();
  const [category, setCategory] = useState<ReportCategory>('map');
  const [text, setText] = useState('');
  const [attach, setAttach] = useState(false);
  const ready = text.trim().length >= 10;

  async function send() {
    let diagnostics: string | null = null;
    if (attach) {
      // Same summary as Diagnóstico: no coordinates, messages, names or codes.
      const snapshot = await readSnapshot().catch(() => undefined);
      diagnostics = buildReport(collectDiagnostics(onlineManager.isOnline(), snapshot));
    }
    const result = await Share.share({
      message: buildProblemReport(category, text, diagnostics),
    });
    if (result.action === Share.sharedAction) {
      haptics.success();
      router.back();
    }
  }

  return (
    <Screen>
      <Text tone="muted">
        Cuéntanos qué pasó. Al terminar eliges por dónde enviarlo (WhatsApp, correo…) a quien
        gestiona Presence. La app no envía nada por su cuenta.
      </Text>
      <Text variant="overline" tone="subtle">
        ¿Dónde está el problema?
      </Text>
      <View style={styles.chips} accessibilityRole="radiogroup">
        {REPORT_CATEGORIES.map((c) => {
          const on = c.id === category;
          return (
            <Pressable
              key={c.id}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              onPress={() => {
                haptics.tap();
                setCategory(c.id);
              }}
              style={[
                styles.chip,
                { backgroundColor: on ? t.colors.primary : t.colors.surfaceAlt },
              ]}
            >
              <Text variant="label" color={on ? t.colors.onPrimary : t.colors.text}>
                {c.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <Field
        label="¿Qué ocurre?"
        value={text}
        onChangeText={setText}
        placeholder="Describe qué hacías y qué esperabas que pasara."
        multiline
      />
      <SwitchRow
        title="Adjuntar diagnóstico"
        subtitle="Versión, sistema y permisos. Nada personal."
        icon="pulse-outline"
        value={attach}
        onValueChange={setAttach}
      />
      <Button
        label="Preparar y compartir"
        icon="share-outline"
        disabled={!ready}
        onPress={() => void send()}
      />
      {!ready ? (
        <Text variant="caption" tone="subtle" align="center">
          Escribe al menos una frase para poder enviarlo.
        </Text>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: radius.pill, minHeight: 40 },
});
