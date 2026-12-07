// Stand-in for MapLibre in the web preview: a street-like backdrop and markers placed by
// their coordinates, so the layout around the map can be judged.
import { forwardRef, useImperativeHandle, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

export type CameraRef = {
  flyTo: (...a: unknown[]) => void;
  easeTo: (...a: unknown[]) => void;
  fitBounds: (...a: unknown[]) => void;
};

const BOUNDS = { minLng: -74.09, maxLng: -74.05, minLat: 4.64, maxLat: 4.68 };

export function Map({ children, style }: { children?: ReactNode; style?: object }) {
  return (
    <View style={[style, styles.map]}>
      {Array.from({ length: 14 }).map((_, i) => (
        <View key={`h${i}`} style={[styles.road, { top: `${i * 7.5}%`, height: i % 3 ? 3 : 7 }]} />
      ))}
      {Array.from({ length: 8 }).map((_, i) => (
        <View
          key={`v${i}`}
          style={[styles.road, styles.vroad, { left: `${i * 13}%`, width: i % 2 ? 3 : 7 }]}
        />
      ))}
      <View style={styles.park} />
      <View style={styles.water} />
      {children}
    </View>
  );
}

export const Camera = forwardRef<CameraRef, object>(function Camera(_props, ref) {
  useImperativeHandle(ref, () => ({ flyTo() {}, easeTo() {}, fitBounds() {} }));
  return null;
});

export function Marker({ lngLat, children }: { lngLat: [number, number]; children?: ReactNode }) {
  const x = (lngLat[0] - BOUNDS.minLng) / (BOUNDS.maxLng - BOUNDS.minLng);
  const y = 1 - (lngLat[1] - BOUNDS.minLat) / (BOUNDS.maxLat - BOUNDS.minLat);
  return (
    <View style={[styles.marker, { left: `${x * 100}%`, top: `${y * 100}%` }]}>{children}</View>
  );
}

const styles = StyleSheet.create({
  map: { backgroundColor: '#E9E6DF', overflow: 'hidden' },
  road: { position: 'absolute', left: 0, right: 0, backgroundColor: '#FFFFFF' },
  vroad: { top: 0, bottom: 0, right: undefined },
  park: {
    position: 'absolute',
    left: '18%',
    top: '30%',
    width: '24%',
    height: '14%',
    backgroundColor: '#CDE8C4',
    borderRadius: 8,
  },
  water: {
    position: 'absolute',
    right: '-10%',
    top: '55%',
    width: '40%',
    height: '20%',
    backgroundColor: '#B9D8F0',
    borderRadius: 40,
  },
  marker: { position: 'absolute', transform: [{ translateX: '-50%' }, { translateY: '-100%' }] },
});
