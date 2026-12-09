import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, type ErrorBoundaryProps } from 'expo-router';
import { useState } from 'react';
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

import { Ripples } from './Halo';
import { readThemePreference, type ThemePreference } from './preferences';
import { darkPalette, lightPalette, radius, spacing } from './theme';
import { resolveScheme } from './ThemeProvider';

const BADGE = 84;
const HALO_PAD = 96;

/** The saved theme, or the system one if storage is what failed. */
function safePreference(): ThemePreference {
  try {
    return readThemePreference();
  } catch {
    return 'system';
  }
}
const HALO = BADGE + HALO_PAD;
const ICON = Math.round(BADGE * 0.44);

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
        <View
          style={styles.hero}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <Ripples
            size={HALO}
            color={c.primary}
            count={3}
            duration={3400}
            from={BADGE / HALO}
            fill={dark ? 0.07 : 0.05}
            maxOpacity={dark ? 0.75 : 0.55}
          />
          <LinearGradient
            colors={c.gradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.badge, { shadowColor: c.primary }]}
          >
            <LinearGradient
              colors={['rgba(255,255,255,0.32)', 'rgba(255,255,255,0)']}
              start={{ x: 0.5, y: 0 }}
              end={{ x: 0.5, y: 0.6 }}
              style={[StyleSheet.absoluteFill, styles.round]}
            />
            <Ionicons name={offline ? 'wifi' : 'construct'} size={ICON} color="#FFFFFF" />
            {offline ? <View style={styles.slash} /> : null}
          </LinearGradient>
          <View style={[styles.spark, styles.sparkA, { backgroundColor: c.accent }]} />
          <View style={[styles.spark, styles.sparkB, { backgroundColor: c.accent }]} />
        </View>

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
            style={({ pressed }) => [
              styles.primaryShadow,
              { shadowColor: c.primary },
              (pressed || busy) && styles.pressed,
            ]}
          >
            <LinearGradient
              colors={c.gradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.button}
            >
              <Ionicons name="refresh" size={18} color={c.onPrimary} />
              <Text style={[styles.buttonText, { color: c.onPrimary }]}>
                {busy ? 'Reintentando…' : 'Reintentar'}
              </Text>
            </LinearGradient>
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
  hero: { width: HALO, height: HALO, alignItems: 'center', justifyContent: 'center' },
  badge: {
    width: BADGE,
    height: BADGE,
    borderRadius: BADGE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOpacity: 0.45,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  round: { borderRadius: BADGE / 2 },
  // Ionicons has no "wifi off", so the slash is drawn over the wifi glyph.
  slash: {
    position: 'absolute',
    width: ICON * 1.15,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#FFFFFF',
    transform: [{ rotate: '45deg' }],
  },
  spark: { position: 'absolute', width: 6, height: 18, borderRadius: 3, opacity: 0.85 },
  sparkA: {
    top: HALO / 2 - BADGE / 2 - 18,
    left: HALO / 2 + BADGE / 2 - 4,
    transform: [{ rotate: '30deg' }],
  },
  sparkB: {
    top: HALO / 2 - BADGE / 2 - 2,
    left: HALO / 2 + BADGE / 2 + 12,
    transform: [{ rotate: '60deg' }],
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
  primaryShadow: {
    borderRadius: radius.pill,
    shadowOpacity: 0.35,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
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
