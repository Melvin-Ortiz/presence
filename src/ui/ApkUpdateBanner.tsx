import * as Updates from 'expo-updates';
import { Linking, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { formatSize, useNewApk } from '@/lib/apk-updates';

import { Icon, Text } from './components';
import { haptics } from './haptics';
import { radius, spacing } from './theme';
import { useTheme } from './ThemeProvider';

/**
 * Android: a newer APK is on the site (a version an over-the-air update cannot bring). One tap
 * downloads it; the person can close the notice for that version (About keeps offering it).
 * Gives way to UpdateBanner while an over-the-air update waits.
 */
export function ApkUpdateBanner() {
  const { apk, hidden, close } = useNewApk();
  const { isUpdatePending } = Updates.useUpdates();
  const t = useTheme();
  const insets = useSafeAreaInsets();
  if (!apk || hidden || (Updates.isEnabled && isUpdatePending)) return null;
  const size = formatSize(apk.size);
  return (
    <View pointerEvents="box-none" style={[styles.wrap, { bottom: insets.bottom + spacing.lg }]}>
      <Animated.View
        entering={FadeInDown.duration(240)}
        exiting={FadeOutDown.duration(180)}
        style={[styles.pill, { backgroundColor: t.colors.primary }, t.shadows.lg]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Versión ${apk.version} disponible. Descargar${size ? `, ${size}` : ''}`}
          accessibilityHint="Descarga el instalador nuevo de Presence"
          onPress={() => {
            haptics.impact();
            void Linking.openURL(apk.url);
          }}
          style={({ pressed }) => [styles.main, pressed && styles.pressed]}
        >
          <Icon name="download-outline" size={18} color={t.colors.onPrimary} />
          <Text variant="label" color={t.colors.onPrimary}>
            {`Versión ${apk.version} disponible · Descargar`}
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Cerrar aviso"
          hitSlop={8}
          onPress={() => {
            haptics.tap();
            close();
          }}
          style={({ pressed }) => [styles.close, pressed && styles.pressed]}
        >
          <Icon name="close" size={18} color={t.colors.onPrimary} />
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center', zIndex: 89 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
    paddingLeft: spacing.lg,
    paddingRight: spacing.xs,
    borderRadius: radius.pill,
    maxWidth: '94%',
  },
  main: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 48,
    flexShrink: 1,
  },
  close: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: spacing.xs,
  },
  pressed: { opacity: 0.85 },
});
