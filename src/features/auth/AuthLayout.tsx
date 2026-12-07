import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/ui/components';
import { radius, spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

/** Branded gradient header with the form on a raised sheet below it. */
export function AuthLayout({
  title,
  subtitle,
  icon = 'location',
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  icon?: 'location' | 'person-add';
  children: ReactNode;
  footer?: ReactNode;
}) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView
      style={[styles.flex, { backgroundColor: t.colors.background }]}
      // Both platforms: Android is edge-to-edge and no longer resizes for the keyboard.
      // Offset 0: these screens have no header, or a transparent one over the content.
      behavior="padding"
    >
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + spacing.lg }]}
        keyboardShouldPersistTaps="handled"
        bounces={false}
      >
        <LinearGradient
          colors={t.colors.gradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.hero, { paddingTop: insets.top + spacing.xxl }]}
        >
          <View style={styles.logo}>
            <Ionicons name={icon} size={34} color="#FFFFFF" />
          </View>
          <Text variant="display" color="#FFFFFF" accessibilityRole="header">
            {title}
          </Text>
          <Text color="rgba(255,255,255,0.88)">{subtitle}</Text>
        </LinearGradient>
        <View style={[styles.sheet, { backgroundColor: t.colors.background }]}>{children}</View>
        {footer ? <View style={styles.footer}>{footer}</View> : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { flexGrow: 1 },
  hero: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxl + spacing.lg,
    gap: spacing.sm,
  },
  logo: {
    width: 64,
    height: 64,
    borderRadius: radius.lg,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  sheet: {
    marginTop: -spacing.xl,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: spacing.lg,
    gap: spacing.md,
  },
  footer: { paddingHorizontal: spacing.lg, alignItems: 'center' },
});
