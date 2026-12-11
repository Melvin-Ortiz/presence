import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, type ErrorBoundaryProps } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useColorScheme,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { errorKind, toUserMessage } from '@/lib/errors';
import { captureError } from '@/lib/telemetry';

import { Illustration } from './Illustration';
import { readThemePreference, type ThemePreference } from './preferences';
import { darkPalette, lightPalette, radius, spacing } from './theme';
import { colorBase, Gloss, Raised } from './depth';
import { resolveScheme } from './ThemeProvider';

/** The saved theme, or the system one if storage is what failed. */
function safePreference(): ThemePreference {
  try {
    return readThemePreference();
  } catch {
    return 'system';
  }
}

/**
 * Shown instead of a crash when a screen throws. Self-contained on purpose: it may render
 * outside the theme provider and before the fonts load, so it uses the system font and reads
 * the palette straight from the theme constants.
 */
export function ErrorScreen({ error, retry }: ErrorBoundaryProps) {
  const system = useColorScheme();
  const dark = resolveScheme(safePreference(), system) === 'dark';
  const c = dark ? darkPalette : lightPalette;
  const [busy, setBusy] = useState(false);
  const offline = errorKind(error) === 'offline';

  useEffect(() => {
    if (!offline) captureError(error, { source: 'boundary', fatal: true });
  }, [error, offline]);

  const title = offline ? 'Sin conexión' : 'Algo no salió bien';
  const body = offline
    ? 'Revisa tu internet y vuelve a intentarlo.'
    : 'Esta pantalla falló. Tus datos están a salvo.';

  function goHome() {
    // The boundary keeps its error until retry() clears it, so navigate and then reset it.
    try {
      router.replace('/');
    } catch {
      // The navigator itself may be what failed; retrying still re-renders it.
    }
    void retry();
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: c.background }]}>
      <ScrollView contentContainerStyle={styles.body} bounces={false}>
        <Illustration
          name={offline ? 'errorOffline' : 'errorCrash'}
          scheme={dark ? 'dark' : 'light'}
          height={200}
          maxWidth={320}
          priority="high"
        />

        <Text style={[styles.title, { color: c.text }]} accessibilityRole="header">
          {title}
        </Text>
        <Text style={[styles.text, { color: c.muted }]}>{body}</Text>

        <View style={styles.actions}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ busy, disabled: busy }}
            disabled={busy}
            onPress={() => {
              setBusy(true);
              void retry().finally(() => setBusy(false));
            }}
            style={busy && styles.pressed}
          >
            {({ pressed }) => (
              <Raised
                radius={radius.pill}
                base={colorBase(c.gradient[1])}
                pressed={pressed || busy}
              >
                <LinearGradient
                  colors={c.gradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.button}
                >
                  <Gloss radius={radius.pill} />
                  <Ionicons name="refresh" size={18} color={c.onPrimary} />
                  <Text style={[styles.buttonText, { color: c.onPrimary }]}>
                    {busy ? 'Reintentando…' : 'Reintentar'}
                  </Text>
                </LinearGradient>
              </Raised>
            )}
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={goHome}
            style={({ pressed }) => [
              styles.button,
              styles.outlined,
              { borderColor: c.border, backgroundColor: c.surface },
              pressed && styles.pressed,
            ]}
          >
            <Ionicons name="home-outline" size={18} color={c.primary} />
            <Text style={[styles.buttonText, { color: c.primary }]}>Ir al inicio</Text>
          </Pressable>
        </View>

        {offline ? null : (
          <View
            style={[styles.details, { backgroundColor: c.surface, borderColor: c.border }]}
            accessibilityLabel="Detalles técnicos"
          >
            <View style={[styles.bug, { backgroundColor: c.primarySoft }]}>
              <Ionicons name="bug" size={18} color={c.primary} />
            </View>
            <View style={styles.detailsText}>
              <Text style={[styles.detailsLabel, { color: c.subtle }]}>Detalles técnicos</Text>
              <Text style={[styles.detailsMessage, { color: c.text }]}>{toUserMessage(error)}</Text>
              <Text selectable numberOfLines={4} style={[styles.code, { color: c.subtle }]}>
                {`${error.name}: ${error.message}`.slice(0, 400)}
              </Text>
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  body: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    gap: spacing.md,
  },
  title: { fontSize: 24, fontWeight: '700', textAlign: 'center' },
  text: { fontSize: 16, lineHeight: 23, textAlign: 'center', maxWidth: 320 },
  actions: { alignSelf: 'stretch', gap: spacing.sm, marginTop: spacing.sm },
  button: {
    minHeight: 52,
    flexDirection: 'row',
    gap: spacing.xs,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: { fontSize: 16, fontWeight: '600' },
  pressed: { opacity: 0.7 },
  outlined: { borderWidth: 1.5 },
  details: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  bug: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailsText: { flex: 1, gap: 4 },
  detailsLabel: { fontSize: 12, fontWeight: '600', letterSpacing: 0.4, textTransform: 'uppercase' },
  detailsMessage: { fontSize: 14, lineHeight: 20, fontWeight: '500' },
  code: {
    fontSize: 12,
    lineHeight: 17,
    fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }),
  },
});
