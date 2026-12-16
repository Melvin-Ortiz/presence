// Places with arrival and departure notices (D35): "Casa", "Colegio"… When I arrive or leave,
// the place's circle reads "Llegué a Casa" in its chat.
import { useQuery, useQueryClient } from '@tanstack/react-query';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, AppState, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { currentPoint } from '@/features/alerts/send';
import { useUserId } from '@/features/auth/session';
import { fetchMyCircles } from '@/features/circles/api';
import { rememberedCircle } from '@/features/map/selected-circle';
import { addPlace, deletePlace, fetchPlaces, placeKeys, watchPlaces } from '@/features/places/api';
import { MAX_PLACES, RADIUS_OPTIONS } from '@/features/places/rules';
import { RowDivider, SettingsCard, SettingsSection } from '@/features/settings/components';
import { toUserMessage } from '@/lib/errors';
import { queryKeys } from '@/lib/query';
import { Button, ErrorText, Field, Icon, Segmented, Text } from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

type Radius = `${(typeof RADIUS_OPTIONS)[number]}`;

/** A place saved from a fix worse than this would fire at the wrong time. */
const MAX_SAVE_ACCURACY_M = 100;

export default function PlacesScreen() {
  const t = useTheme();
  const userId = useUserId();
  const queryClient = useQueryClient();
  const places = useQuery({ queryKey: placeKeys.mine, queryFn: fetchPlaces });
  const circles = useQuery({ queryKey: queryKeys.circles, queryFn: fetchMyCircles });
  const [name, setName] = useState('');
  const [radius, setRadius] = useState<Radius>('200');
  const [circleChoice, setCircle] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Without "Siempre" the phone cannot watch places with the app closed.
  const always = useQuery({
    queryKey: ['places-background-permission'],
    queryFn: async () => (await Location.getBackgroundPermissionsAsync()).granted,
  });
  const { refetch } = always;
  useEffect(() => {
    // Back from Settings: check again and start watching if it was just allowed.
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      void refetch().then((r) => {
        if (r.data) void watchPlaces(places.data ?? []).catch(() => undefined);
      });
    });
    return () => sub.remove();
  }, [refetch, places.data]);

  const myCircles = circles.data ?? [];
  const remembered = rememberedCircle();
  const circleId =
    circleChoice ?? myCircles.find((c) => c.id === remembered)?.id ?? myCircles[0]?.id ?? null;
  const list = places.data ?? [];
  const full = list.length >= MAX_PLACES;
  const circleName = (id: string) => myCircles.find((c) => c.id === id)?.name ?? 'Círculo';

  async function refresh() {
    const next = await queryClient.fetchQuery({ queryKey: placeKeys.mine, queryFn: fetchPlaces });
    await watchPlaces(next).catch(() => undefined);
  }

  async function onAdd() {
    if (!circleId || !name.trim()) return;
    setBusy(true);
    setError(null);
    try {
      // Up to 15 s for a good fix, and never an old point: the place must be where I stand.
      const point = await currentPoint(15_000, 30_000);
      if (!point) throw new Error('location_unavailable');
      if (point.accuracy_m == null || point.accuracy_m > MAX_SAVE_ACCURACY_M)
        throw new Error('location_imprecise');
      await addPlace(userId, {
        circle_id: circleId,
        name: name.trim(),
        lat: point.lat,
        lng: point.lng,
        radius_m: Number(radius),
      });
      await refresh();
      haptics.success();
      setName('');
    } catch (e) {
      haptics.warning();
      setError(toUserMessage(e));
    } finally {
      setBusy(false);
    }
  }

  function onDelete(id: string, placeName: string) {
    Alert.alert(`¿Borrar ${placeName}?`, 'Ya no se avisará cuando llegues o salgas.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Borrar',
        style: 'destructive',
        onPress: () =>
          void deletePlace(id)
            .then(refresh)
            .catch((e) => setError(toUserMessage(e))),
      },
    ]);
  }

  return (
    <SafeAreaView
      edges={['bottom', 'left', 'right']}
      style={[styles.flex, { backgroundColor: t.colors.background }]}
    >
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text tone="muted">
          Cuando llegues a uno de tus lugares o salgas de él, su círculo lo leerá en el chat. El
          teléfono lo detecta solo, aunque la app esté cerrada. No se avisa mientras estés en pausa.
        </Text>

        {always.data === false ? (
          <View style={[styles.warn, { backgroundColor: t.colors.warnSoft }]}>
            <Text variant="bodyStrong">Falta un permiso para estos avisos</Text>
            <Text tone="muted">
              Permite la ubicación «Siempre» para que el teléfono vigile tus lugares. Sin ese
              permiso no se envían avisos de llegada ni de salida.
            </Text>
            <Button
              label="Revisar permisos"
              size="sm"
              variant="secondary"
              fullWidth={false}
              onPress={() => router.push('/settings/permissions')}
            />
          </View>
        ) : null}

        <SettingsSection title="Tus lugares" icon="bookmark-outline">
          <SettingsCard>
            {list.length === 0 ? (
              <View style={styles.empty}>
                <Text tone="muted" align="center">
                  {places.isPending ? 'Cargando…' : 'Todavía no guardaste ningún lugar.'}
                </Text>
              </View>
            ) : (
              list.map((p, i) => (
                <View key={p.id}>
                  {i === 0 ? null : <RowDivider />}
                  {/* No icon per row: one drawing may not repeat on a screen (docs/16). */}
                  <View style={styles.row}>
                    <View style={styles.flex}>
                      <Text variant="bodyStrong" numberOfLines={1}>
                        {p.name}
                      </Text>
                      <Text variant="caption" tone="muted" numberOfLines={1}>
                        {`${circleName(p.circle_id)} · ${p.radius_m} m a la redonda`}
                      </Text>
                    </View>
                    <Button
                      label="Borrar"
                      size="sm"
                      variant="secondary"
                      fullWidth={false}
                      onPress={() => onDelete(p.id, p.name)}
                    />
                  </View>
                </View>
              ))
            )}
          </SettingsCard>
        </SettingsSection>

        <SettingsSection title="Guardar donde estás" icon="add-circle-outline">
          <View style={styles.form}>
            <Field
              label="Nombre"
              placeholder="Casa, Colegio, Trabajo…"
              value={name}
              onChangeText={setName}
              maxLength={40}
              returnKeyType="done"
            />
            {myCircles.length > 1 && myCircles.length <= 3 ? (
              <View style={styles.group}>
                <Text variant="label">Avisar a</Text>
                <Segmented
                  label="Círculo que recibe los avisos"
                  options={myCircles.map((c) => ({ value: c.id, label: c.name }))}
                  value={circleId ?? ''}
                  onChange={setCircle}
                />
              </View>
            ) : null}
            {myCircles.length > 3 ? (
              <View style={styles.group}>
                <Text variant="label">Avisar a</Text>
                {/* Many circles do not fit side by side: one row each, the chosen one checked. */}
                <SettingsCard>
                  {myCircles.map((c, i) => (
                    <View key={c.id}>
                      {i === 0 ? null : <RowDivider />}
                      <Pressable
                        onPress={() => setCircle(c.id)}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: c.id === circleId }}
                        style={styles.choice}
                      >
                        <Text style={styles.flex} numberOfLines={1}>
                          {c.name}
                        </Text>
                        {c.id === circleId ? (
                          <Icon name="checkmark" size={20} color={t.colors.primary} />
                        ) : null}
                      </Pressable>
                    </View>
                  ))}
                </SettingsCard>
              </View>
            ) : null}
            <View style={styles.group}>
              <Text variant="label">Tamaño del lugar</Text>
              <Segmented
                label="Tamaño del lugar"
                options={RADIUS_OPTIONS.map((r) => ({ value: `${r}` as Radius, label: `${r} m` }))}
                value={radius}
                onChange={setRadius}
              />
            </View>
            <ErrorText>{error}</ErrorText>
            <Button
              label={full ? `Máximo ${MAX_PLACES} lugares` : 'Guardar este lugar'}
              icon="pin"
              loading={busy}
              disabled={full || !circleId || !name.trim()}
              onPress={() => void onAdd()}
            />
            <Text variant="caption" tone="subtle" align="center">
              Se guarda tu ubicación de ahora. Ve al lugar para guardarlo.
            </Text>
          </View>
        </SettingsSection>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: spacing.md, gap: spacing.lg, paddingBottom: spacing.xl },
  empty: { padding: spacing.lg },
  warn: { padding: spacing.md, borderRadius: 16, gap: spacing.sm, alignItems: 'flex-start' },
  choice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
    minHeight: 48,
  },
  form: { gap: spacing.md },
  group: { gap: spacing.xs },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
  },
});
