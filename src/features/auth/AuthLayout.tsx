import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, Text } from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { radius, spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

// Text on the brand gradient: white reads well on both themes' gradient stops.
const ON_BRAND = '#FFFFFF';
const ON_BRAND_MUTED = 'rgba(255,255,255,0.88)';

/**
 * Shared frame for sign-in and register: a compact brand header on the gradient and the form
 * on a rounded sheet that overlaps it, so the two read as one flow in both themes.
 */
export function AuthLayout({
  title,
  subtitle,
  back,
  children,
  footer,
}: {
  /** Form title ("Bienvenido de nuevo", "Crea tu cuenta"). */
  title: string;
  subtitle: string;
  /** Shows a back button over the header (register). */
  back?: boolean;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView
      style={[styles.flex, { backgroundColor: t.colors.background }]}
      // Both platforms: Android is edge-to-edge and no longer resizes for the keyboard.
      behavior="padding"
    >
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + spacing.lg }]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        bounces={false}
      >
        <LinearGradient
          colors={t.colors.gradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.hero, { paddingTop: insets.top + spacing.lg }]}
        >
          {back ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Volver a iniciar sesión"
              hitSlop={8}
              onPress={() => {
                haptics.tap();
                if (router.canGoBack()) router.back();
                else router.replace('/sign-in');
              }}
              style={({ pressed }) => [styles.back, pressed && styles.pressed]}
            >
              <Ionicons name="arrow-back" size={24} color={ON_BRAND} />
            </Pressable>
          ) : null}
          <View style={styles.mark} accessibilityElementsHidden importantForAccessibility="no">
            <View style={styles.markInner}>
              <Ionicons name="location" size={34} color={t.colors.primary} />
            </View>
          </View>
          <Text variant="display" color={ON_BRAND} align="center" accessibilityRole="header">
            Presence
          </Text>
          <Text color={ON_BRAND_MUTED} align="center" style={styles.tagline}>
            Comparte tu ubicación y conversa con tu círculo, en tiempo real.
          </Text>
        </LinearGradient>
        <View
          style={[
            styles.sheet,
            { backgroundColor: t.colors.background, borderColor: t.colors.border },
          ]}
        >
          <View style={styles.formHead}>
            <Text variant="title" accessibilityRole="header">
              {title}
            </Text>
            <Text tone="muted">{subtitle}</Text>
          </View>
          {children}
          {footer ? <View style={styles.footer}>{footer}</View> : null}
          <View style={styles.trust} accessible>
            <Icon name="shield-checkmark-outline" size={16} color={t.colors.subtle} />
            <Text variant="caption" tone="subtle" style={styles.trustText}>
              Solo tus círculos ven dónde estás. Sin anuncios ni rastreo, y puedes pausar o borrar
              tu cuenta cuando quieras.
            </Text>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/** "¿No tienes cuenta? Crear una": one line, the action in primary, 48 dp tall. */
export function AuthSwitchLink({
  question,
  action,
  onPress,
}: {
  question: string;
  action: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${question} ${action}`}
      onPress={() => {
        haptics.tap();
        onPress();
      }}
      style={({ pressed }) => [styles.switch, pressed && styles.pressed]}
    >
      <Text tone="muted" align="center">
        {question}{' '}
        <Text tone="primary" variant="bodyStrong">
          {action}
        </Text>
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { flexGrow: 1 },
  hero: {
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxl + spacing.md,
    gap: spacing.xs + 2,
  },
  back: {
    alignSelf: 'flex-start',
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.16)',
    marginBottom: -spacing.lg,
  },
  mark: {
    width: 84,
    height: 84,
    borderRadius: 42,
    padding: 6,
    backgroundColor: 'rgba(255,255,255,0.22)',
    marginBottom: spacing.xs,
  },
  markInner: {
    flex: 1,
    borderRadius: 36,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tagline: { maxWidth: 320 },
  sheet: {
    flexGrow: 1,
    marginTop: -spacing.xl,
    borderTopLeftRadius: radius.xl + 4,
    borderTopRightRadius: radius.xl + 4,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg + 4,
    gap: spacing.md + 4,
  },
  formHead: { gap: spacing.xs },
  footer: { alignItems: 'center' },
  trust: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'center',
    gap: 6,
    marginTop: 'auto',
    paddingTop: spacing.lg,
  },
  trustText: { flexShrink: 1, maxWidth: 300 },
  switch: { minHeight: 48, justifyContent: 'center', paddingHorizontal: spacing.sm },
  pressed: { opacity: 0.75 },
});
