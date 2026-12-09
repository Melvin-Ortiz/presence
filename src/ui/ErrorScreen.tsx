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

import { errorKind } from '@/lib/errors';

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
  const [details, setDetails] = useState(false);
  const offline = errorKind(error) === 'offline';

  const title = offline ? 'Sin conexión' : 'Algo no salió bien';
  const body = offline ? 'Revisa tu internet y vuelve a intentarlo.' : 'Tus datos están a salvo.';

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
            <Ionicons
              name={offline ? 'cloud-offline' : 'construct'}
              size={Math.round(BADGE * 0.44)}
              color="#FFFFFF"
            />
          </LinearGradient>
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
              styles.button,
              { backgroundColor: c.primary },
              (pressed || busy) && styles.pressed,
            ]}
          >
            <Ionicons name="refresh" size={18} color={c.onPrimary} />
            <Text style={[styles.buttonText, { color: c.onPrimary }]}>
              {busy ? 'Reintentando…' : 'Reintentar'}
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={goHome}
            style={({ pressed }) => [
              styles.button,
              { backgroundColor: c.surfaceAlt },
              pressed && styles.pressed,
            ]}
          >
            <Ionicons name="home" size={18} color={c.text} />
            <Text style={[styles.buttonText, { color: c.text }]}>Ir al inicio</Text>
          </Pressable>
        </View>

        {offline ? null : (
          <View style={styles.detailsWrap}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: details }}
              onPress={() => setDetails((d) => !d)}
              hitSlop={8}
              style={styles.detailsToggle}
            >
              <Text style={[styles.link, { color: c.subtle }]}>
                {details ? 'Ocultar detalles' : 'Ver detalles'}
              </Text>
              <Ionicons name={details ? 'chevron-up' : 'chevron-down'} size={14} color={c.subtle} />
            </Pressable>
            {details ? (
              <View style={[styles.details, { backgroundColor: c.surfaceAlt }]}>
                <Text selectable style={[styles.code, { color: c.subtle }]}>
                  {`${error.name}: ${error.message}`.slice(0, 400)}
                </Text>
              </View>
            ) : null}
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
  detailsWrap: { alignSelf: 'stretch', alignItems: 'center', gap: spacing.sm },
  detailsToggle: { flexDirection: 'row', alignItems: 'center', gap: 4, padding: spacing.xs },
  link: { fontSize: 14, fontWeight: '500' },
  details: { alignSelf: 'stretch', borderRadius: radius.md, padding: spacing.md, gap: spacing.xs },
  code: {
    fontSize: 12,
    lineHeight: 17,
    fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }),
  },
});
