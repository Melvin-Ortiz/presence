import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, Text } from '@/ui/components';
import { withAlpha } from '@/ui/color';
import { haptics } from '@/ui/haptics';
import { Illustration } from '@/ui/Illustration';
import { spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

/**
 * Shared frame for sign-in and register: the product illustration over a soft wash of the brand
 * color, the name and promise of the app, then the form, so the two read as one flow in both themes.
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
  const { height } = useWindowDimensions();
  // Big on tall phones, compact on short ones so the form still shows without scrolling.
  const artHeight = Math.round(Math.min(230, Math.max(150, height * 0.24)));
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
        <View style={[styles.hero, { paddingTop: insets.top + spacing.md }]}>
          {/* A wash of the brand color that fades into the screen, behind the illustration. */}
          <LinearGradient
            colors={[
              withAlpha(t.colors.primary, t.scheme === 'dark' ? 0.22 : 0.1),
              withAlpha(t.colors.primary, 0),
            ]}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            style={StyleSheet.absoluteFill}
            pointerEvents="none"
          />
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
              style={({ pressed }) => [
                styles.back,
                { backgroundColor: t.colors.surface, borderColor: t.colors.border },
                pressed && styles.pressed,
              ]}
            >
              <Ionicons name="arrow-back" size={24} color={t.colors.text} />
            </Pressable>
          ) : null}
          <Illustration name="authHeader" height={artHeight} maxWidth={460} priority="high" />
          <Text variant="display" align="center" accessibilityRole="header">
            Presence
          </Text>
          <Text tone="muted" align="center" style={styles.tagline}>
            Comparte tu ubicación y conversa con tu círculo, en tiempo real.
          </Text>
        </View>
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
    paddingBottom: spacing.md,
    gap: spacing.xs + 2,
  },
  back: {
    alignSelf: 'flex-start',
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: -spacing.xl,
    zIndex: 1,
  },
  tagline: { maxWidth: 320 },
  sheet: {
    flexGrow: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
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
