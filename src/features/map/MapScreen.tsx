import { Camera, Map, Marker, type CameraRef } from '@maplibre/maplibre-react-native';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { AppState, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useUserId } from '@/features/auth/session';
import { useConversations } from '@/features/chat/hooks';
import { totalUnread } from '@/features/chat/model';
import { fetchMyCircles } from '@/features/circles/api';
import { PermissionBanner } from '@/features/permissions/components';
import { toUserMessage } from '@/lib/errors';
import { queryKeys } from '@/lib/query';
import { isPaused } from '@/location/pause';
import { setMapPrecision } from '@/location/service';
import { pendingCount } from '@/location/upload';
import { Body, Button, ErrorText, Loading, Screen } from '@/ui/components';
import { colors, spacing } from '@/ui/theme';

import { useCircleMap } from './api';
import { MemberCard } from './MemberCard';
import { MemberMarker } from './MemberMarker';
import { boundsFor } from './model';
import { pickCircle, rememberCircle, rememberedCircle } from './selected-circle';

// Free vector tiles, no key or card (docs/07-costo-cero.md). Attribution stays visible.
const MAP_STYLE = 'https://tiles.openfreemap.org/styles/liberty';

export function MapScreen() {
  const circles = useQuery({ queryKey: queryKeys.circles, queryFn: fetchMyCircles });
  const [chosen, setChosen] = useState<string | null>(() => rememberedCircle());

  if (circles.isPending) return <Loading />;
  if (circles.error) {
    return (
      <Screen>
        <ErrorText>{toUserMessage(circles.error)}</ErrorText>
      </Screen>
    );
  }
  const circleId = pickCircle(
    circles.data.map((c) => c.id),
    chosen,
  );
  if (!circleId) return <NoCircle />;

  return (
    <LiveMap
      circleId={circleId}
      circles={circles.data}
      onChooseCircle={(id) => {
        rememberCircle(id);
        setChosen(id);
      }}
    />
  );
}

function NoCircle() {
  return (
    <Screen>
      <PermissionBanner />
      <Body>
        Aún no estás en ningún círculo. Crea uno e invita a quien quieras, o únete con el código que
        te compartieron.
      </Body>
      <Button label="Crear círculo" onPress={() => router.push('/circles/new')} />
      <Button
        label="Unirme con un código"
        variant="secondary"
        onPress={() => router.push('/circles/join')}
      />
      <Button label="Ajustes" variant="secondary" onPress={() => router.push('/settings')} />
    </Screen>
  );
}

function LiveMap({
  circleId,
  circles,
  onChooseCircle,
}: {
  circleId: string;
  circles: { id: string; name: string }[];
  onChooseCircle: (id: string) => void;
}) {
  const userId = useUserId();
  const map = useCircleMap(circleId);
  const camera = useRef<CameraRef>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const fittedFor = useRef<string | null>(null);

  // High GPS accuracy only while the map is visible in the foreground.
  useEffect(() => {
    void setMapPrecision(AppState.currentState === 'active');
    const sub = AppState.addEventListener('change', (s) => void setMapPrecision(s === 'active'));
    return () => {
      sub.remove();
      void setMapPrecision(false);
    };
  }, []);

  const members = map.data ?? [];
  const bounds = boundsFor(members);

  // Frame everybody once per circle, when the first locations arrive.
  useEffect(() => {
    if (!bounds || fittedFor.current === circleId) return;
    fittedFor.current = circleId;
    camera.current?.fitBounds(bounds, { padding: { top: 120, bottom: 120, left: 60, right: 60 } });
  }, [bounds, circleId]);

  const pending = useQuery({
    queryKey: ['pending-locations'],
    queryFn: pendingCount,
    refetchInterval: 30_000,
  });
  const conversations = useConversations();
  const unread = totalUnread(conversations.data ?? []);
  const me = members.find((m) => m.user_id === userId);
  const paused = isPaused(me?.sharing_paused_until);
  const selectedMember = members.find((m) => m.user_id === selected) ?? null;

  return (
    <View style={styles.container}>
      <Map
        style={StyleSheet.absoluteFill}
        mapStyle={MAP_STYLE}
        attribution
        logo={false}
        onPress={() => setSelected(null)}
        accessibilityLabel="Mapa del círculo"
      >
        <Camera ref={camera} initialViewState={{ center: [-74.08, 4.6], zoom: 3 }} />
        {members.map((m) =>
          m.location ? (
            <Marker
              key={m.user_id}
              id={m.user_id}
              lngLat={[m.location.lng, m.location.lat]}
              anchor="center"
              selected={m.user_id === selected}
              onPress={() => setSelected(m.user_id)}
              accessibilityLabel={`Ubicación de ${m.display_name}`}
            >
              <MemberMarker member={m} selected={m.user_id === selected} />
            </Marker>
          ) : null,
        )}
      </Map>

      <SafeAreaView edges={['top', 'left', 'right']} style={styles.top} pointerEvents="box-none">
        <PermissionBanner />
        <ErrorText>{map.error ? toUserMessage(map.error) : null}</ErrorText>
        {pending.data ? (
          <Text style={styles.notice} accessibilityLiveRegion="polite">
            {`Sin conexión: ${pending.data} ${pending.data === 1 ? 'ubicación espera' : 'ubicaciones esperan'} para enviarse.`}
          </Text>
        ) : null}
        {circles.length > 1 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.chips} accessibilityRole="tablist">
              {circles.map((c) => (
                <Chip
                  key={c.id}
                  label={c.name}
                  active={c.id === circleId}
                  onPress={() => {
                    fittedFor.current = null;
                    setSelected(null);
                    onChooseCircle(c.id);
                  }}
                />
              ))}
            </View>
          </ScrollView>
        ) : null}
        <View style={styles.toolbar}>
          <Chip
            label={paused ? 'En pausa' : 'Compartiendo'}
            active={!paused}
            onPress={() => router.push('/pause')}
            hint="Cambiar si compartes tu ubicación"
          />
          <Chip
            label={unread > 0 ? `Chats (${unread})` : 'Chats'}
            onPress={() => router.push('/chats')}
            hint={unread > 0 ? `${unread} mensajes sin leer` : undefined}
          />
          <Chip label="Círculos" onPress={() => router.push('/circles')} />
          <Chip label="Ajustes" onPress={() => router.push('/settings')} />
        </View>
      </SafeAreaView>

      <SafeAreaView
        edges={['bottom', 'left', 'right']}
        style={styles.bottom}
        pointerEvents="box-none"
      >
        {!selectedMember && !map.isPending && !bounds ? (
          <Text style={styles.notice}>
            Aún nadie de este círculo comparte su ubicación. Aparecerán aquí en cuanto lo hagan.
          </Text>
        ) : null}
        {selectedMember ? (
          <MemberCard
            member={selectedMember}
            isMe={selectedMember.user_id === userId}
            onClose={() => setSelected(null)}
            onCenter={() => {
              const l = selectedMember.location;
              if (l) camera.current?.flyTo({ center: [l.lng, l.lat], zoom: 15 });
            }}
          />
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.chips}>
              {members.map((m) => (
                <Chip
                  key={m.user_id}
                  label={m.user_id === userId ? 'Tú' : m.display_name}
                  onPress={() => setSelected(m.user_id)}
                  hint="Ver detalles"
                />
              ))}
              {bounds ? (
                <Chip
                  label="Ver a todos"
                  onPress={() =>
                    camera.current?.fitBounds(bounds, {
                      padding: { top: 120, bottom: 120, left: 60, right: 60 },
                    })
                  }
                />
              ) : null}
            </View>
          </ScrollView>
        )}
      </SafeAreaView>
    </View>
  );
}

function Chip({
  label,
  onPress,
  active,
  hint,
}: {
  label: string;
  onPress: () => void;
  active?: boolean;
  hint?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={{ selected: !!active }}
      onPress={onPress}
      style={({ pressed }) => [styles.chip, active && styles.chipActive, pressed && styles.pressed]}
    >
      <Text style={[styles.chipLabel, active && styles.chipLabelActive]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surface },
  top: { position: 'absolute', top: 0, left: 0, right: 0, padding: spacing.sm, gap: spacing.sm },
  bottom: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: spacing.sm },
  toolbar: { flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' },
  chips: { flexDirection: 'row', gap: spacing.sm },
  chip: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: 22,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipLabel: { fontSize: 16, fontWeight: '600', color: colors.text },
  chipLabelActive: { color: colors.onPrimary },
  pressed: { opacity: 0.7 },
  notice: {
    alignSelf: 'flex-start',
    padding: spacing.sm,
    borderRadius: 8,
    backgroundColor: colors.background,
    color: colors.warn,
    fontWeight: '600',
  },
});
