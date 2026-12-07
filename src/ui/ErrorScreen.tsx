import Ionicons from '@expo/vector-icons/Ionicons';
import type { ErrorBoundaryProps } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, useColorScheme, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { toUserMessage } from '@/lib/errors';

import { darkPalette, lightPalette, radius, spacing } from './theme';

/**
 * Shown instead of a crash when a screen throws. Self-contained on purpose: it may render
 * outside the theme provider and before the fonts load, so it uses the system font.
 */
export function ErrorScreen({ error, retry }: ErrorBoundaryProps) {
  const c = useColorScheme() === 'dark' ? darkPalette : lightPalette;
  const [busy, setBusy] = useState(false);
  const message = toUserMessage(error);
  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: c.background }]}>
      <View style={styles.body}>
        <View style={[styles.icon, { backgroundColor: c.dangerSoft }]}>
          <Ionicons name="alert-circle" size={36} color={c.danger} />
        </View>
        <Text style={[styles.title, { color: c.text }]} accessibilityRole="header">
          Algo no salió bien
        </Text>
        <Text style={[styles.text, { color: c.muted }]}>
          {message}
          {'\n'}Tus datos están a salvo. Prueba de nuevo.
        </Text>
        <Pressable
          accessibilityRole="button"
          disabled={busy}
          onPress={() => {
            setBusy(true);
            void retry().finally(() => setBusy(false));
          }}
          style={({ pressed }) => [
            styles.button,
            { backgroundColor: c.primary },
            (pressed || busy) && styles.pressed,
          ]}
        >
          <Text style={[styles.buttonText, { color: c.onPrimary }]}>Reintentar</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  body: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    gap: spacing.md,
  },
  icon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: 22, fontWeight: '700', textAlign: 'center' },
  text: { fontSize: 16, lineHeight: 23, textAlign: 'center' },
  button: {
    minHeight: 48,
    minWidth: 180,
    marginTop: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: { fontSize: 16, fontWeight: '600' },
  pressed: { opacity: 0.7 },
});
