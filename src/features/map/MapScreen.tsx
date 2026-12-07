import { Camera, Map, Marker, type CameraRef } from '@maplibre/maplibre-react-native';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  FadeIn,
  FadeInUp,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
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
import {
  Button,
  EmptyState,
  ErrorText,
  Icon,
  Loading,
  Screen,
  Skeleton,
  Text,
} from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { radius, spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

import { useCircleMap } from './api';
import { trayOrder } from './geo';
import { MapBanners } from './MapBanners';
import { CONTROL_WIDTH, MapControl, MapFab } from './MapControls';
import { CirclePicker, MapHeader } from './MapHeader';
import { AvatarRow, MemberList } from './MemberList';
import { MemberMarker } from './MemberMarker';
import { FocusRow, MemberDetail } from './MemberPanel';
import { MemberSheet } from './MemberSheet';
import { membersLabel, sharingLabel } from './presentation';
import { boundsFor, type MapMember } from './model';
import { pickCircle, rememberCircle, rememberedCircle } from './selected-circle';
import { mapStyleUrl } from './style';
import { useGlide } from './useGlide';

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

function GlidingMarker({
  member,
  selected,
  isMe,
  onPress,
}: {
  member: MapMember;
  selected: boolean;
  isMe: boolean;
  onPress: () => void;
}) {
  const l = member.location!;
  const at = useGlide({ lat: l.lat, lng: l.lng });
  return (
    <Marker
      id={member.user_id}
      lngLat={[at.lng, at.lat]}
      anchor="bottom"
      selected={selected}
      onPress={onPress}
      accessibilityLabel={`Ubicación de ${member.display_name}`}
    >
      <MemberMarker member={member} selected={selected} isMe={isMe} />
    </Marker>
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
  const [following, setFollowing] = useState<string | null>(null);
  const [level, setLevel] = useState(0);
  const sheetHeight = useSharedValue(0);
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

  const members = useMemo(() => trayOrder(map.data ?? [], userId), [map.data, userId]);
  const bounds = boundsFor(members);

  // Frame everybody once per circle, when the first locations arrive.
  useEffect(() => {
    if (!bounds || fittedFor.current === circleId) return;
    fittedFor.current = circleId;
    camera.current?.fitBounds(bounds, { padding: FIT_PADDING });
  }, [bounds, circleId]);

  // Follow mode: keep the followed person centered as their location updates.
  const followed = members.find((m) => m.user_id === following)?.location ?? null;
  const fLat = followed?.lat;
  const fLng = followed?.lng;
  useEffect(() => {
    if (fLat == null || fLng == null) return;
    camera.current?.easeTo({ center: [fLng, fLat], duration: 900 });
  }, [fLat, fLng]);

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
  const focus = selectedMember ?? me ?? null;
  const followedName = members.find((m) => m.user_id === following)?.display_name;
  const circleName = circles.find((c) => c.id === circleId)?.name ?? 'Círculo';

  const fitAll = () => {
    setFollowing(null);
    if (bounds) camera.current?.fitBounds(bounds, { padding: FIT_PADDING });
  };
  const flyTo = (m: MapMember, zoom = 16) => {
    const l = m.location;
    if (l) camera.current?.flyTo({ center: [l.lng, l.lat], zoom, duration: 1200 });
  };
  const pick = (m: MapMember) => {
    setSelected(m.user_id);
    setLevel(0);
    flyTo(m, 15);
  };

  // The locate/fit buttons ride on top of the sheet and fade out once it covers the map.
  const fabStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -sheetHeight.get() }],
    opacity: sheetHeight.get() > 0 && level === 0 ? 1 : 0,
  }));

  return (
    <View style={[styles.container, { backgroundColor: t.colors.surfaceAlt }]}>
      <Map
        style={StyleSheet.absoluteFill}
        mapStyle={mapStyleUrl(t.scheme)}
        attribution
        logo={false}
        compass
        onPress={() => {
          setSelected(null);
          setPicking(false);
          setLevel(0);
        }}
        onRegionWillChange={(e) => {
          if (e.nativeEvent.userInteraction) setFollowing(null);
        }}
        accessibilityLabel="Mapa del círculo"
      >
        <Camera ref={camera} initialViewState={{ center: [-74.08, 4.6], zoom: 3 }} />
        {members.map((m) =>
          m.location ? (
            <GlidingMarker
              key={m.user_id}
              member={m}
              isMe={m.user_id === userId}
              selected={m.user_id === selected}
              onPress={() => {
                haptics.tap();
                setSelected(m.user_id);
                setLevel(0);
              }}
            />
          ) : null,
        )}
      </Map>

      <SafeAreaView edges={['top', 'left', 'right']} style={styles.top} pointerEvents="box-none">
        <MapHeader
          circleName={circleName}
          paused={paused}
          pickerOpen={picking}
          onCircle={() => setPicking((v) => !v)}
          onLive={() => router.push('/pause')}
        />
        {picking ? (
          <CirclePicker
            circles={circles}
            current={circleId}
            onPick={(id) => {
              setPicking(false);
              if (id === circleId) return;
              fittedFor.current = null;
              setSelected(null);
              setFollowing(null);
              onChooseCircle(id);
            }}
            onManage={() => {
              setPicking(false);
              router.push('/circles');
            }}
          />
        ) : null}
        <MapBanners pending={pending.data ?? 0} />
        <PermissionBanner />
        <ErrorText>{map.error ? toUserMessage(map.error) : null}</ErrorText>
        <View style={styles.side} pointerEvents="box-none">
          {followedName ? (
            <Animated.View entering={FadeInUp.duration(200)} style={styles.followWrap}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Siguiendo a ${followedName}`}
                accessibilityHint="Dejar de seguir"
                onPress={() => {
                  haptics.tap();
                  setFollowing(null);
                }}
                style={[styles.follow, { backgroundColor: t.colors.primary }, t.shadows.md]}
              >
                <Icon name="navigate" size={16} color={t.colors.onPrimary} />
                <Text
                  variant="label"
                  color={t.colors.onPrimary}
                  numberOfLines={1}
                  style={styles.shrink}
                >
                  Siguiendo a {followedName.split(' ')[0]}
                </Text>
                <Icon name="close" size={16} color={t.colors.onPrimary} />
              </Pressable>
            </Animated.View>
          ) : (
            <View style={styles.flex} />
          )}
          <View style={styles.controls} pointerEvents="box-none">
            <MapControl
              icon="chatbubbles-outline"
              label="Chats"
              a11yLabel={unread > 0 ? `Chats, ${unread} sin leer` : 'Chats'}
              badge={unread}
              onPress={() => router.push('/chats')}
            />
            <MapControl
              icon="people-outline"
              label="Miembros"
              active={level > 0}
              a11yLabel={level > 0 ? 'Ocultar la lista de miembros' : 'Ver la lista de miembros'}
              onPress={() => setLevel((l) => (l > 0 ? 0 : 1))}
            />
            <MapControl
              icon="settings-outline"
              label="Ajustes"
              onPress={() => router.push('/settings')}
            />
          </View>
        </View>
      </SafeAreaView>

      <Animated.View style={[styles.fabs, fabStyle]} pointerEvents="box-none">
        {me?.location ? (
          <MapFab
            icon="locate"
            label="Centrar en mí"
            onPress={() => {
              setFollowing(null);
              flyTo(me);
            }}
          />
        ) : null}
        {bounds ? <MapFab icon="scan-outline" label="Ver a todos" onPress={fitAll} /> : null}
      </Animated.View>

      <MemberSheet
        level={level}
        onLevel={setLevel}
        height={sheetHeight}
        peek={
          <View style={styles.peek}>
            <View style={styles.peekHead}>
              <Text variant="subheading" style={styles.flex} accessibilityRole="header">
                {membersLabel(members.length)}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={level > 0 ? 'Ocultar la lista' : 'Ver todos los miembros'}
                hitSlop={8}
                onPress={() => {
                  haptics.tap();
                  setLevel((l) => (l > 0 ? 0 : 2));
                }}
                style={styles.toggle}
              >
                <Text variant="label" tone="primary">
                  {level > 0 ? 'Ocultar' : 'Ver todos'}
                </Text>
                <Icon
                  name={level > 0 ? 'chevron-down' : 'chevron-up'}
                  size={16}
                  color={t.colors.primary}
                />
              </Pressable>
            </View>
            {map.isPending ? (
              <View style={styles.skeleton}>
                <Skeleton width={48} height={48} rounded={24} />
                <View style={styles.flex}>
                  <Skeleton width="60%" />
                  <View style={styles.gap} />
                  <Skeleton width="40%" height={12} />
                </View>
              </View>
            ) : (
              <>
                {members.length > 1 ? (
                  <AvatarRow members={members} myId={userId} onPick={pick} />
                ) : null}
                {!bounds ? (
                  <Text variant="caption" tone="muted">
                    Aún nadie de este círculo comparte su ubicación. Aparecerán aquí en cuanto lo
                    hagan.
                  </Text>
                ) : null}
                {focus ? (
                  <Animated.View key={focus.user_id} entering={FadeIn.duration(180)}>
                    <FocusRow
                      member={focus}
                      isMe={focus.user_id === userId}
                      onPress={selectedMember ? undefined : () => pick(focus)}
                      onClose={selectedMember ? () => setSelected(null) : undefined}
                    />
                    {selectedMember ? (
                      <MemberDetail
                        member={selectedMember}
                        isMe={selectedMember.user_id === userId}
                        following={following === selectedMember.user_id}
                        onCenter={() => {
                          setFollowing(null);
                          flyTo(selectedMember);
                        }}
                        onFollow={() => {
                          const next =
                            following === selectedMember.user_id ? null : selectedMember.user_id;
                          setFollowing(next);
                          if (next) flyTo(selectedMember);
                        }}
                      />
                    ) : null}
                  </Animated.View>
                ) : null}
              </>
            )}
          </View>
        }
      >
        <View style={styles.listHead}>
          <Text variant="overline" tone="subtle">
            Miembros del círculo
          </Text>
          <Text variant="caption" tone="muted">
            {sharingLabel(members)}
          </Text>
        </View>
        <MemberList members={members} myId={userId} onPick={pick} />
      </MemberSheet>
    </View>
  );
}

const FIT_PADDING = { top: 180, bottom: 280, left: 60, right: CONTROL_WIDTH + 48 };

const styles = StyleSheet.create({
  flex: { flex: 1 },
  shrink: { flexShrink: 1 },
  gap: { height: 6 },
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
  side: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  followWrap: { flex: 1, alignItems: 'flex-start' },
  follow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 40,
    maxWidth: '100%',
    paddingHorizontal: spacing.md - 2,
    borderRadius: radius.pill,
  },
  controls: { gap: spacing.sm + 2 },
  fabs: {
    position: 'absolute',
    right: spacing.md,
    bottom: spacing.sm + 4,
    gap: spacing.sm + 2,
  },
  peek: { gap: spacing.sm + 4, paddingBottom: spacing.sm },
  peekHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: 2, minHeight: 32 },
  skeleton: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm + 4 },
  listHead: { gap: 2, paddingTop: spacing.sm, paddingBottom: spacing.xs },
});
