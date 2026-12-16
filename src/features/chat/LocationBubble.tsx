import { Camera, Map, Marker } from '@maplibre/maplibre-react-native';
import type { ReactNode } from 'react';
import { Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { accuracyText, directionsFallbackUrl, directionsUrl } from '@/features/map/model';
import { mapStyleUrl } from '@/features/map/style';
import { withAlpha } from '@/ui/color';
import { Icon } from '@/ui/components';
import { fontFamily, spacing } from '@/ui/theme';
import { makeStyles, useTheme } from '@/ui/ThemeProvider';

export const LOCATION_CARD_WIDTH = 256;

/** "Mi ubicación ahora" card: map preview, accuracy and a directions action. */
export function LocationBubble({
  lat,
  lng,
  accuracy,
  label,
  meta,
  onLongPress,
  event,
  lateAt,
}: {
  lat: number;
  lng: number;
  accuracy: number | null | undefined;
  label: string;
  meta?: ReactNode;
  /** The bubble's menu (react, reply): these Pressables take the touch, so they forward it. */
  onLongPress?: () => void;
  /** SOS or "Ya llegué" (D35): changes the title and, for SOS, the color. */
  event?: string | null;
  /** Sent late for lack of signal: the time it really happened ("8:05 a. m."). */
  lateAt?: string | null;
}) {
  const styles = useStyles();
  const t = useTheme();
  async function open() {
    try {
      await Linking.openURL(directionsUrl(Platform.OS === 'ios' ? 'ios' : 'android', lat, lng));
    } catch {
      await Linking.openURL(directionsFallbackUrl(lat, lng, label));
    }
  }
  const acc = accuracyText(accuracy ?? null);
  const sos = event === 'sos';
  const tone = sos ? t.colors.danger : t.colors.ok;
  const title = sos
    ? 'SOS · Necesito ayuda'
    : event === 'arrived'
      ? 'Ya llegué'
      : event === 'meeting_point'
        ? 'Punto de encuentro'
        : event === 'still'
          ? 'Llevo rato sin moverme'
          : 'Ubicación actual';
  return (
    <View style={styles.wrap}>
      <Pressable
        onPress={open}
        onLongPress={onLongPress}
        delayLongPress={300}
        accessibilityRole="button"
        accessibilityLabel={`Ubicación de ${label}${acc ? `, precisión ${acc}` : ''}. Abrir cómo llegar`}
      >
        <View pointerEvents="none" style={styles.map}>
          <Map
            style={StyleSheet.absoluteFill}
            mapStyle={mapStyleUrl(t.scheme)}
            attribution={false}
            logo={false}
            compass={false}
          >
            <Camera initialViewState={{ center: [lng, lat], zoom: 15 }} />
            <Marker lngLat={[lng, lat]} anchor="center">
              <View style={styles.halo}>
                <View style={styles.pin} />
              </View>
            </Marker>
          </Map>
          <Text style={styles.attribution}>© OpenStreetMap · OpenFreeMap</Text>
        </View>
        <View style={styles.info}>
          <View style={[styles.infoIcon, { backgroundColor: withAlpha(tone, 0.16) }]}>
            <Icon
              name={sos ? 'alert-circle' : event === 'arrived' ? 'checkmark-done' : 'location'}
              size={16}
              color={tone}
            />
          </View>
          <View style={styles.flex}>
            <Text style={[styles.title, sos && { color: t.colors.danger }]}>{title}</Text>
            <Text style={styles.sub} numberOfLines={1}>
              {lateAt
                ? `Sin señal · era de las ${lateAt}`
                : acc
                  ? `Precisión ${acc}`
                  : 'Compartida desde el chat'}
            </Text>
          </View>
          {meta}
        </View>
      </Pressable>
      <Pressable
        onPress={open}
        onLongPress={onLongPress}
        delayLongPress={300}
        accessibilityRole="button"
        accessibilityLabel="Cómo llegar"
        style={({ pressed }) => [styles.action, pressed && styles.pressed]}
      >
        <Icon name="navigate" size={16} color={t.colors.primary} />
        <Text style={styles.actionText}>Cómo llegar</Text>
      </Pressable>
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  flex: { flex: 1 },
  wrap: { width: LOCATION_CARD_WIDTH },
  map: { height: 140, borderRadius: 12, overflow: 'hidden', backgroundColor: colors.surfaceAlt },
  halo: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: withAlpha(colors.primary, 0.22),
  },
  pin: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.primary,
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  attribution: {
    position: 'absolute',
    left: 6,
    bottom: 4,
    fontSize: 9,
    fontFamily: fontFamily.regular,
    color: '#475569',
    backgroundColor: 'rgba(255,255,255,0.75)',
    paddingHorizontal: 4,
    borderRadius: 4,
    overflow: 'hidden',
  },
  info: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.xs,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xs,
  },
  infoIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: 15, fontFamily: fontFamily.semibold, color: colors.text },
  sub: { fontSize: 12, fontFamily: fontFamily.regular, color: colors.muted },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 40,
    marginTop: spacing.xs,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: withAlpha(colors.muted, 0.35),
  },
  pressed: { opacity: 0.7 },
  actionText: { fontSize: 15, fontFamily: fontFamily.semibold, color: colors.primary },
}));
