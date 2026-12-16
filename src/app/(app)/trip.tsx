// "Voy en camino" (D36): pick where I am going; the circle sees the destination and the
// estimated arrival, and reads "Llegué" by itself when I get there.
import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { currentPoint } from '@/features/alerts/send';
import { useUserId } from '@/features/auth/session';
import { distanceMeters, formatDistance } from '@/features/map/geo';
import { fetchPlaces, placeKeys } from '@/features/places/api';
import { RowDivider, SettingsCard, SettingsSection } from '@/features/settings/components';
import { extrasKey, fetchCircleExtras, startTrip } from '@/features/trips/api';
import type { Destination } from '@/features/trips/rules';
import { toUserMessage } from '@/lib/errors';
import { Button, ErrorText, Text } from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

export default function TripScreen() {
  const t = useTheme();
  const userId = useUserId();
  const { circle } = useLocalSearchParams<{ circle?: string }>();
  const circleId = circle || null;
  const places = useQuery({ queryKey: placeKeys.mine, queryFn: fetchPlaces });
  const extras = useQuery({
    queryKey: extrasKey(circleId ?? ''),
    queryFn: () => fetchCircleExtras(circleId!),
    enabled: !!circleId,
  });
  const here = useQuery({ queryKey: ['here'], queryFn: () => currentPoint(), staleTime: 30_000 });
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const options: (Destination & { id: string; hint: string | null })[] = [
    ...(extras.data?.meeting
      ? [
          {
            id: 'meeting',
            name: extras.data.meeting.name,
            lat: extras.data.meeting.lat,
            lng: extras.data.meeting.lng,
            hint: 'Del círculo',
          },
        ]
      : []),
    ...(places.data ?? []).map((p) => ({
      id: p.id,
      name: p.name,
      lat: p.lat,
      lng: p.lng,
      hint: null,
    })),
  ];

  async function go(d: Destination & { id: string }) {
    if (!circleId) return;
    setBusy(d.id);
    setError(null);
    try {
      const point = here.data ?? (await currentPoint());
      if (!point) throw new Error('location_unavailable');
      await startTrip(userId, circleId, d, point);
      haptics.success();
      router.back();
    } catch (e) {
      haptics.warning();
      setError(toUserMessage(e));
    } finally {
      setBusy(null);
    }
  }

  return (
    <SafeAreaView
      edges={['bottom', 'left', 'right']}
      style={[styles.flex, { backgroundColor: t.colors.background }]}
    >
      <ScrollView contentContainerStyle={styles.content}>
        <Text tone="muted">
          Tu círculo verá a dónde vas y a qué hora llegas. Cuando llegues, se lo avisamos solos y el
          viaje termina.
        </Text>
        <ErrorText>{error}</ErrorText>
        <SettingsSection title="¿A dónde vas?" icon="car-outline">
          <SettingsCard>
            {options.length === 0 ? (
              <View style={styles.empty}>
                <Text tone="muted" align="center">
                  {places.isPending ? 'Cargando…' : 'Guarda un lugar o fija un punto de encuentro.'}
                </Text>
              </View>
            ) : (
              options.map((o, i) => (
                <View key={o.id}>
                  {i === 0 ? null : <RowDivider />}
                  <Pressable
                    onPress={() => void go(o)}
                    disabled={!!busy}
                    accessibilityRole="button"
                    accessibilityLabel={`Voy en camino a ${o.name}`}
                    style={({ pressed }) => [
                      styles.row,
                      pressed && { backgroundColor: t.colors.surfaceAlt },
                    ]}
                  >
                    <View style={styles.flex}>
                      <Text variant="bodyStrong" numberOfLines={1}>
                        {o.name}
                      </Text>
                      <Text variant="caption" tone="muted" numberOfLines={1}>
                        {[
                          o.hint,
                          here.data ? `A ${formatDistance(distanceMeters(here.data, o))}` : null,
                        ]
                          .filter(Boolean)
                          .join(' · ') || ' '}
                      </Text>
                    </View>
                    <Text variant="label" tone="primary">
                      {busy === o.id ? 'Enviando…' : 'Ir'}
                    </Text>
                  </Pressable>
                </View>
              ))
            )}
          </SettingsCard>
        </SettingsSection>
        <Button
          label="Guardar un lugar nuevo"
          variant="secondary"
          onPress={() => router.push('/places')}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: spacing.md, gap: spacing.lg, paddingBottom: spacing.xl },
  empty: { padding: spacing.lg },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
    minHeight: 56,
  },
});
