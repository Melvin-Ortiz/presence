import { Linking, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useOnline } from '@/lib/network';
import { STATUS_PAGE_URL, useServiceDown } from '@/lib/service-health';

import { Icon, Text } from './components';
import { FadeInView } from './FadeInView';
import { radius, spacing } from './theme';
import { useTheme } from './ThemeProvider';

/**
 * Floating notice while the phone has no internet, or while it has internet but Presence's
 * server does not answer (src/lib/service-health.ts). Queries pause and the location queue
 * keeps the points until the connection returns (docs/02, "Sin conexión"; docs/INCIDENTES.md).
 */
export function OfflineBanner() {
  const online = useOnline();
  const serviceDown = useServiceDown();
  const t = useTheme();
  const insets = useSafeAreaInsets();
  if (online && !serviceDown) return null;
  const offline = !online;
  return (
    <View
      pointerEvents={offline ? 'none' : 'box-none'}
      style={[styles.wrap, { top: insets.top + spacing.xs }]}
    >
      <FadeInView duration={200}>
        <Pressable
          disabled={offline}
          onPress={() => void Linking.openURL(STATUS_PAGE_URL)}
          style={[
            styles.pill,
            { backgroundColor: offline ? t.colors.text : t.colors.warnSoft },
            t.shadows.md,
          ]}
          accessibilityRole={offline ? 'alert' : 'link'}
          accessibilityLiveRegion="assertive"
          accessibilityHint={offline ? undefined : 'Abre la página de estado'}
        >
          <Icon
            name={offline ? 'cloud-offline' : 'warning'}
            size={16}
            color={offline ? t.colors.background : t.colors.warn}
          />
          <Text variant="label" color={offline ? t.colors.background : t.colors.warn}>
            {offline ? 'Sin conexión · se enviará al volver' : 'Presence tiene fallas · ver estado'}
          </Text>
        </Pressable>
      </FadeInView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center', zIndex: 100 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.pill,
  },
});
