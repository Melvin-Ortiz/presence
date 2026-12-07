import { Camera, Map, Marker } from '@maplibre/maplibre-react-native';
import { Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { accuracyText, directionsFallbackUrl, directionsUrl } from '@/features/map/model';
import { mapStyleUrl } from '@/features/map/style';
import { fontFamily, spacing } from '@/ui/theme';
import { makeStyles, useTheme } from '@/ui/ThemeProvider';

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
  const styles = useStyles();
  const { scheme } = useTheme();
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
          mapStyle={mapStyleUrl(scheme)}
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

const useStyles = makeStyles(({ colors }) => ({
  wrap: { gap: spacing.xs, width: 240 },
  map: { height: 140, borderRadius: 12, overflow: 'hidden', backgroundColor: colors.surface },
  pin: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.primary,
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  caption: { fontSize: 14, fontFamily: fontFamily.medium, color: colors.text },
  attribution: { fontSize: 11, fontFamily: fontFamily.regular, color: colors.subtle },
}));
