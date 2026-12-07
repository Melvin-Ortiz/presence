import { Camera, Map, Marker, type CameraRef } from '@maplibre/maplibre-react-native';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { AppState, Pressable, ScrollView, StyleSheet, View } from 'react-native';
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
import { isStale } from '@/location/time';
import { pendingCount } from '@/location/upload';
import {
  Avatar,
  Badge,
  Button,
  EmptyState,
  ErrorText,
  Icon,
  IconButton,
  ListRow,
  Loading,
  Screen,
  Text,
  type IconName,
} from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { radius, spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

import { useCircleMap } from './api';
import { MemberCard } from './MemberCard';
import { MemberMarker } from './MemberMarker';
import { boundsFor } from './model';
import { pickCircle, rememberCircle, rememberedCircle } from './selected-circle';
import { mapStyleUrl } from './style';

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
      <EmptyState
        icon="map-outline"
        title="Tu mapa está listo"
        body="Crea un círculo e invita a quien quieras, o únete con el código que te compartieron."
      />
      <Button label="Crear círculo" icon="add" onPress={() => router.push('/circles/new')} />
      <Button
        label="Unirme con un código"
        icon="key-outline"
        variant="secondary"
        onPress={() => router.push('/circles/join')}
      />
      <Button
        label="Ajustes"
        icon="settings-outline"
        variant="ghost"
        onPress={() => router.push('/settings')}
      />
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
  const t = useTheme();
  const userId = useUserId();
  const map = useCircleMap(circleId);
  const [picking, setPicking] = useState(false);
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
    camera.current?.fitBounds(bounds, { padding: FIT_PADDING });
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

  const fitAll = () => {
    if (bounds) camera.current?.fitBounds(bounds, { padding: FIT_PADDING });
  };
  const circleName = circles.find((c) => c.id === circleId)?.name ?? 'Círculo';

  return (
    <View style={[styles.container, { backgroundColor: t.colors.surfaceAlt }]}>
      <Map
        style={StyleSheet.absoluteFill}
        mapStyle={mapStyleUrl(t.scheme)}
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
              anchor="bottom"
              selected={m.user_id === selected}
              onPress={() => {
                haptics.tap();
                setSelected(m.user_id);
              }}
              accessibilityLabel={`Ubicación de ${m.display_name}`}
            >
              <MemberMarker member={m} selected={m.user_id === selected} />
            </Marker>
          ) : null,
        )}
      </Map>

      <SafeAreaView edges={['top', 'left', 'right']} style={styles.top} pointerEvents="box-none">
        <View style={styles.topRow} pointerEvents="box-none">
          <Pill
            icon="people"
            label={circleName}
            trailing={circles.length > 1 ? 'chevron-down' : undefined}
            onPress={() => (circles.length > 1 ? setPicking((v) => !v) : router.push('/circles'))}
            hint={circles.length > 1 ? 'Cambiar de círculo' : 'Ver el círculo'}
          />
          <View style={styles.flex} />
          <Pill
            icon={paused ? 'pause' : 'radio'}
            label={paused ? 'En pausa' : 'En vivo'}
            tone={paused ? 'warn' : 'ok'}
            onPress={() => router.push('/pause')}
            hint="Cambiar si compartes tu ubicación"
          />
        </View>
        {picking ? (
          <View
            style={[styles.picker, { backgroundColor: t.colors.elevated }, t.shadows.lg]}
            accessibilityRole="menu"
          >
            {circles.map((c) => (
              <ListRow
                key={c.id}
                title={c.name}
                icon={c.id === circleId ? 'checkmark-circle' : 'ellipse-outline'}
                chevron={false}
                onPress={() => {
                  fittedFor.current = null;
                  setSelected(null);
                  setPicking(false);
                  onChooseCircle(c.id);
                }}
              />
            ))}
          </View>
        ) : null}
        <PermissionBanner />
        <ErrorText>{map.error ? toUserMessage(map.error) : null}</ErrorText>
        {pending.data ? (
          <Badge
            tone="warn"
            icon="cloud-offline-outline"
            label={`Sin conexión: ${pending.data} ${pending.data === 1 ? 'ubicación espera' : 'ubicaciones esperan'}`}
          />
        ) : null}
        <View style={styles.fabs} pointerEvents="box-none">
          <IconButton
            floating
            icon="chatbubbles"
            label={unread > 0 ? `Chats, ${unread} sin leer` : 'Chats'}
            badge={unread}
            onPress={() => router.push('/chats')}
          />
          <IconButton
            floating
            icon="people-circle"
            label="Círculos"
            onPress={() => router.push('/circles')}
          />
          <IconButton
            floating
            icon="settings-sharp"
            label="Ajustes"
            onPress={() => router.push('/settings')}
          />
        </View>
      </SafeAreaView>

      <SafeAreaView
        edges={['bottom', 'left', 'right']}
        style={styles.bottom}
        pointerEvents="box-none"
      >
        {selectedMember ? (
          <MemberCard
            member={selectedMember}
            isMe={selectedMember.user_id === userId}
            onClose={() => setSelected(null)}
            onCenter={() => {
              const l = selectedMember.location;
              if (l) camera.current?.flyTo({ center: [l.lng, l.lat], zoom: 16 });
            }}
          />
        ) : (
          <View style={[styles.tray, { backgroundColor: t.colors.elevated }, t.shadows.lg]}>
            <View style={styles.trayHead}>
              <Text variant="subheading" style={styles.flex}>
                {members.length === 1 ? '1 persona' : `${members.length} personas`}
              </Text>
              {bounds ? (
                <Button
                  size="sm"
                  variant="secondary"
                  icon="scan-outline"
                  label="Ver a todos"
                  fullWidth={false}
                  onPress={fitAll}
                />
              ) : null}
            </View>
            {!map.isPending && !bounds ? (
              <Text variant="caption" tone="muted">
                Aún nadie de este círculo comparte su ubicación. Aparecerán aquí en cuanto lo hagan.
              </Text>
            ) : null}
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.people}>
                {members.map((m) => {
                  const live = m.location && !isStale(m.location.recorded_at);
                  return (
                    <Pressable
                      key={m.user_id}
                      accessibilityRole="button"
                      accessibilityLabel={`${m.user_id === userId ? 'Tú' : m.display_name}. Ver detalles`}
                      onPress={() => {
                        haptics.tap();
                        setSelected(m.user_id);
                        const l = m.location;
                        if (l) camera.current?.flyTo({ center: [l.lng, l.lat], zoom: 15 });
                      }}
                      style={({ pressed }) => [styles.person, pressed && styles.pressed]}
                    >
                      <Avatar
                        name={m.display_name}
                        url={m.avatar_url}
                        color={m.color}
                        size={52}
                        ring
                        status={
                          isPaused(m.sharing_paused_until) || !m.location
                            ? 'off'
                            : live
                              ? 'live'
                              : 'stale'
                        }
                      />
                      <Text variant="caption" numberOfLines={1} style={styles.personName}>
                        {m.user_id === userId ? 'Tú' : m.display_name.split(' ')[0]}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </ScrollView>
          </View>
        )}
      </SafeAreaView>
    </View>
  );
}

function Pill({
  icon,
  label,
  onPress,
  hint,
  trailing,
  tone = 'default',
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  hint?: string;
  trailing?: IconName;
  tone?: 'default' | 'ok' | 'warn';
}) {
  const t = useTheme();
  const fg = tone === 'ok' ? t.colors.ok : tone === 'warn' ? t.colors.warn : t.colors.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      onPress={() => {
        haptics.tap();
        onPress();
      }}
      style={({ pressed }) => [
        styles.pill,
        { backgroundColor: t.colors.elevated },
        t.shadows.md,
        pressed && styles.pressed,
      ]}
    >
      <Icon name={icon} size={16} color={fg} />
      <Text variant="label" color={fg} numberOfLines={1} style={styles.pillLabel}>
        {label}
      </Text>
      {trailing ? <Icon name={trailing} size={14} color={t.colors.muted} /> : null}
    </Pressable>
  );
}

const FIT_PADDING = { top: 160, bottom: 220, left: 60, right: 80 };

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { flex: 1 },
  top: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    gap: spacing.sm,
  },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 40,
    paddingHorizontal: spacing.md - 2,
    borderRadius: radius.pill,
    maxWidth: 220,
  },
  pillLabel: { flexShrink: 1 },
  picker: { borderRadius: radius.lg, overflow: 'hidden', alignSelf: 'flex-start', minWidth: 220 },
  fabs: { alignSelf: 'flex-end', gap: spacing.sm + 2 },
  bottom: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: spacing.md },
  tray: { borderRadius: radius.xl, padding: spacing.md, gap: spacing.sm },
  trayHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  people: { flexDirection: 'row', gap: spacing.md, paddingTop: spacing.xs },
  person: { alignItems: 'center', gap: 4, width: 64 },
  personName: { maxWidth: 64 },
  pressed: { opacity: 0.8, transform: [{ scale: 0.97 }] },
});
