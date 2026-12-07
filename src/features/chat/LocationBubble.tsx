import { Camera, Map, Marker } from '@maplibre/maplibre-react-native';
import { Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { accuracyText, directionsFallbackUrl, directionsUrl } from '@/features/map/model';
import { colors, spacing } from '@/ui/theme';

const MAP_STYLE = 'https://tiles.openfreemap.org/styles/liberty';

/** "Mi ubicación ahora" message: a small non-interactive map; tap opens directions. */
export function LocationBubble({
  lat,
  lng,
  accuracy,
  label,
}: {
  lat: number;
  lng: number;
  accuracy: number | null | undefined;
  label: string;
}) {
  async function open() {
    try {
      await Linking.openURL(directionsUrl(Platform.OS === 'ios' ? 'ios' : 'android', lat, lng));
    } catch {
      await Linking.openURL(directionsFallbackUrl(lat, lng, label));
    }
  }
  const acc = accuracyText(accuracy ?? null);
  return (
    <Pressable
      onPress={open}
      accessibilityRole="button"
      accessibilityLabel={`Ubicación de ${label}. Abrir cómo llegar`}
      style={styles.wrap}
    >
      <View pointerEvents="none" style={styles.map}>
        <Map
          style={StyleSheet.absoluteFill}
          mapStyle={MAP_STYLE}
          attribution={false}
          logo={false}
          compass={false}
        >
          <Camera initialViewState={{ center: [lng, lat], zoom: 15 }} />
          <Marker lngLat={[lng, lat]} anchor="bottom">
            <View style={styles.pin} />
          </Marker>
        </Map>
      </View>
      <Text style={styles.caption}>
        {`Ubicación compartida${acc ? ` (${acc})` : ''} · Toca para ver cómo llegar`}
      </Text>
      <Text style={styles.attribution}>© OpenStreetMap · OpenFreeMap</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.xs, width: 240 },
  map: { height: 140, borderRadius: 12, overflow: 'hidden', backgroundColor: colors.surface },
  pin: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.danger,
    borderWidth: 3,
    borderColor: colors.background,
  },
  caption: { fontSize: 14, color: colors.text },
  attribution: { fontSize: 11, color: colors.muted },
});
