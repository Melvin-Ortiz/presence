// "Tu día" (D36): where someone stopped and for how long, day by day. Mine for the last 7 days
// (that is all the history kept); a guardian sees a minor's last 30 days (D37).
import { useQuery } from '@tanstack/react-query';
import * as Location from 'expo-location';
import { useLocalSearchParams, useNavigation } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useUserId } from '@/features/auth/session';
import { formatKm, trailMeters } from '@/features/map/geo';
import { formatAddress } from '@/features/map/model';
import { cachedPlaces } from '@/features/places/api';
import { RowDivider, SettingsCard, SettingsSection } from '@/features/settings/components';
import { clock } from '@/features/trips/rules';
import { fetchDayHistory } from '@/features/visits/api';
import {
  computeVisits,
  dayLabel,
  dayStart,
  durationText,
  type Visit,
} from '@/features/visits/rules';
import { toUserMessage } from '@/lib/errors';
import { ErrorText, IconButton, Text } from '@/ui/components';
import { spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

function VisitRow({ v }: { v: Visit }) {
  const address = useQuery({
    queryKey: ['address', Math.round(v.lat * 1000) / 1000, Math.round(v.lng * 1000) / 1000],
    queryFn: async () =>
      formatAddress((await Location.reverseGeocodeAsync({ latitude: v.lat, longitude: v.lng }))[0]),
    enabled: !v.place,
    staleTime: Infinity,
    retry: false,
  });
  const title = v.place ?? address.data ?? 'Lugar sin nombre';
  return (
    <View style={styles.row}>
      <View style={styles.flex}>
        <Text variant="bodyStrong" numberOfLines={1}>
          {title}
        </Text>
        <Text variant="caption" tone="muted">
          {`${clock(new Date(v.start))} – ${clock(new Date(v.end))}`}
        </Text>
      </View>
      <Text variant="label" tone="muted">
        {durationText(v.end - v.start)}
      </Text>
    </View>
  );
}

export default function DayScreen() {
  const t = useTheme();
  const me = useUserId();
  const params = useLocalSearchParams<{ user?: string; name?: string; days?: string }>();
  const userId = params.user ?? me;
  const maxDays = Math.min(30, Math.max(1, Number(params.days) || 7));
  const [ago, setAgo] = useState(0);
  const navigation = useNavigation();
  useEffect(() => {
    navigation.setOptions({ title: params.name ? `Día de ${params.name}` : 'Tu día' });
  }, [navigation, params.name]);

  const from = dayStart(ago);
  const to = dayStart(ago - 1);
  const history = useQuery({
    queryKey: ['day-history', userId, from.toISOString()],
    queryFn: () => fetchDayHistory(userId, from, to),
  });
  const mine = userId === me;
  const visits = useMemo(
    () => computeVisits(history.data ?? [], mine ? cachedPlaces() : []),
    [history.data, mine],
  );
  const km = formatKm(trailMeters((history.data ?? []).map((p) => [p.lng, p.lat])));

  return (
    <SafeAreaView
      edges={['bottom', 'left', 'right']}
      style={[styles.flex, { backgroundColor: t.colors.background }]}
    >
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.stepper}>
          <IconButton
            icon="chevron-back"
            label="Día anterior"
            onPress={() => setAgo((d) => Math.min(maxDays - 1, d + 1))}
          />
          <Text variant="subheading" style={styles.flex} align="center">
            {dayLabel(ago)}
          </Text>
          <IconButton
            icon="chevron-forward"
            label="Día siguiente"
            onPress={() => setAgo((d) => Math.max(0, d - 1))}
          />
        </View>
        <ErrorText>{history.error ? toUserMessage(history.error) : null}</ErrorText>
        <Text tone="muted" align="center">
          {history.isPending
            ? 'Cargando…'
            : (history.data ?? []).length === 0
              ? 'No hay ubicaciones guardadas este día.'
              : `${km} recorridos · ${visits.length} ${visits.length === 1 ? 'parada' : 'paradas'}`}
        </Text>
        {visits.length > 0 ? (
          <SettingsSection title="Paradas" icon="time-outline">
            <SettingsCard>
              {visits.map((v, i) => (
                <View key={v.start}>
                  {i === 0 ? null : <RowDivider />}
                  <VisitRow v={v} />
                </View>
              ))}
            </SettingsCard>
          </SettingsSection>
        ) : null}
        <Text variant="caption" tone="subtle" align="center">
          {mine
            ? 'Solo tú ves tu día. Se guarda 7 días y después se borra solo.'
            : 'Paradas de 5 minutos o más.'}
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: spacing.md, gap: spacing.md, paddingBottom: spacing.xl },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
  },
});
