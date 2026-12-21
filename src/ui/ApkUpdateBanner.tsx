import * as Updates from 'expo-updates';
import { Linking, Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { installApk, useApkInstall } from '@/lib/apk-install';
import { formatSize, useNewApk } from '@/lib/apk-updates';

import { Icon, Text } from './components';
import { haptics } from './haptics';
import { radius, spacing } from './theme';
import { useTheme } from './ThemeProvider';

/**
 * A newer installer is on the site (a version an over-the-air update cannot bring).
 * Android: one tap downloads the APK inside the app and opens Android's installer, showing the
 * progress. iPhone: an app cannot install another one, so the tap opens the iPhone steps of the
 * Instalar page (the IPA goes in again with Sideloadly from a computer, keeping the data).
 * The person can close the notice for that version (About keeps offering it).
 * Gives way to UpdateBanner while an over-the-air update waits.
 */
export function ApkUpdateBanner() {
  const { apk, hidden, close } = useNewApk();
  const { isUpdatePending } = Updates.useUpdates();
  const install = useApkInstall();
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const busy = install.phase !== 'idle';
  if (!apk || (hidden && !busy) || (Updates.isEnabled && isUpdatePending)) return null;
  const ios = Platform.OS === 'ios';
  const size = ios ? null : formatSize(apk.size);
  const label = ios
    ? `Versión ${apk.version} disponible · Cómo instalarla`
    : install.phase === 'downloading'
      ? `Descargando versión ${apk.version}${install.percent == null ? '…' : ` · ${install.percent}%`}`
      : install.phase === 'opening'
        ? 'Abriendo el instalador…'
        : `Versión ${apk.version} disponible · Instalar`;
  return (
    <View pointerEvents="box-none" style={[styles.wrap, { bottom: insets.bottom + spacing.lg }]}>
      <Animated.View
        entering={FadeInDown.duration(240)}
        exiting={FadeOutDown.duration(180)}
        style={[styles.pill, { backgroundColor: t.colors.primary }, t.shadows.lg]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={busy ? label : `${label}${size ? `, ${size}` : ''}`}
          accessibilityHint={
            ios
              ? 'Abre la página Instalar: en iPhone se instala desde el computador con Sideloadly'
              : 'Descarga la versión nueva y abre el instalador de Android'
          }
          accessibilityState={{ busy, disabled: busy }}
          disabled={busy}
          onPress={() => {
            haptics.impact();
            if (ios) void Linking.openURL(apk.url).catch(() => undefined);
            else void installApk(apk);
          }}
          style={({ pressed }) => [styles.main, pressed && styles.pressed]}
        >
          <Icon
            name={ios ? 'phone-portrait-outline' : 'download-outline'}
            size={18}
            color={t.colors.onPrimary}
          />
          <Text variant="label" color={t.colors.onPrimary}>
            {label}
          </Text>
        </Pressable>
        {busy ? null : (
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
        )}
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
