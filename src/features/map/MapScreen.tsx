import {
  Camera,
  GeoJSONSource,
  Layer,
  Map,
  Marker,
  type CameraRef,
} from '@maplibre/maplibre-react-native';
import { onlineManager, useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, AppState, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  FadeIn,
  FadeOut,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { useUserId } from '@/features/auth/session';
import { useConversations } from '@/features/chat/hooks';
import { totalUnread } from '@/features/chat/model';
import { fetchMyCircles } from '@/features/circles/api';
import { useSocialInbox } from '@/features/friends/hooks';
import { extrasKey, fetchCircleExtras } from '@/features/trips/api';
import { PermissionBanner } from '@/features/permissions/components';
import { toUserMessage } from '@/lib/errors';
import { queryKeys } from '@/lib/query';
import { isPaused } from '@/location/pause';
import { setMapPrecision } from '@/location/service';
import { isStale } from '@/location/time';
import { pendingCount, retryQueue, stuckPendingCount } from '@/location/upload';
import {
  Button,
  EmptyState,
  ErrorText,
  GlyphIcon,
  Icon,
  Loading,
  Screen,
  Skeleton,
  Text,
} from '@/ui/components';
import { FadeInView } from '@/ui/FadeInView';
import { haptics } from '@/ui/haptics';
import { radius, spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

import { fetchUnfollowable, useCircleMap, useLocalFix } from './api';
import { formatKm, startOfToday, trailMeters, trayOrder } from './geo';
import { MapBanners } from './MapBanners';
import { CONTROL_WIDTH, MapControl, MapFab } from './MapControls';
import { CirclePicker, MapHeader } from './MapHeader';
import { AvatarRow, MemberList } from './MemberList';
import { MemberMarker } from './MemberMarker';
import { DetailHeader, FocusRow, MemberDetail } from './MemberPanel';
import { MemberSheet } from './MemberSheet';
import { membersLabel, sharingLabel } from './presentation';
import { accuracyRing, boundsFor, showsAccuracyRing, type MapMember } from './model';
import { etaText, straightLine } from './route';
import { pickCircle, rememberCircle, rememberedCircle } from './selected-circle';
import { moveCamera } from './camera';
import { mapStyleUrl } from './style';
import { fetchTrail } from './trail';
import { useFollowRoute } from './useFollowRoute';
import { glideForFixNow, useGlide } from './useGlide';
import { useScreenLoad, useTrackOnce } from '@/lib/telemetry/perf';

export function MapScreen() {
  const circles = useQuery({ queryKey: queryKeys.circles, queryFn: fetchMyCircles });
  const [chosen, setChosen] = useState<string | null>(() => rememberedCircle());
  // "Ver en el mapa" from a circle passes ?circle=<id>: switch to it once per request.
  const { circle: asked } = useLocalSearchParams<{ circle?: string }>();
  const [handled, setHandled] = useState(asked);
  useScreenLoad('map', !circles.isPending);
  useTrackOnce('map_viewed', undefined, circles.isSuccess);
  if (asked && asked !== handled) {
    setHandled(asked);
    setChosen(asked);
  }

  // First start without connection (nothing saved yet): say so instead of a spinner forever.
  if (circles.isPending && circles.fetchStatus === 'paused') {
    return (
      <Screen>
        <EmptyState
          illustration="errorOffline"
          title="Sin conexión"
          body="Conéctate una vez para cargar tus círculos. Después, Presence abre aunque no tengas internet."
        />
      </Screen>
    );
  }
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
        illustration="emptyMap"
        title="Tu mapa está listo"
        body="Crea uno o únete con un código."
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
  // My own marker moves with every fix of this phone, without the round trip to the server.
  useLocalFix(circleId, userId);
  const [headerBottom, setHeaderBottom] = useState(64);
  const [picking, setPicking] = useState(false);
  const camera = useRef<CameraRef>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [followPick, setFollowing] = useState<string | null>(null);
  // Camera focus: the selected person the camera keeps centered while they move. It is
  // independent of "Seguir" (`following`), which draws a route to the person.
  const [focus, setFocus] = useState<string | null>(null);
  // Who turned off "Permitir que me sigan" in this circle: never followed, even mid-follow.
  const unfollowable = useQuery({
    queryKey: ['unfollowable', circleId],
    queryFn: () => fetchUnfollowable(circleId),
    staleTime: 60_000,
  });
  const blockedFollow = new Set(unfollowable.data ?? []);
  const following = followPick && !blockedFollow.has(followPick) ? followPick : null;
  const [level, setLevel] = useState(0);
  // Full screen: only the exit button stays; a tapped member brings the bottom sheet back.
  const [immersive, setImmersive] = useState(false);
  const insets = useSafeAreaInsets();
  const sheetHeight = useSharedValue(0);
  const fittedFor = useRef<string | null>(null);
  // Rotation of the map, to show a north button (the native compass hid behind the header).
  const [bearing, setBearing] = useState(0);
  const viewCenter = useRef<[number, number]>([-74.08, 4.6]);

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
    moveCamera(camera.current, (c) => c.fitBounds(bounds, { padding: FIT_PADDING }));
  }, [bounds, circleId]);

  // Keep the camera on the focused person (or the one followed by route) as their location updates.
  const followed = members.find((m) => m.user_id === following)?.location ?? null;
  const focused = members.find((m) => m.user_id === focus)?.location ?? null;
  const camTarget = focused ?? followed;
  const fLat = camTarget?.lat;
  const fLng = camTarget?.lng;
  const followFixAt = useRef<number | null>(null);
  useEffect(() => {
    if (fLat == null || fLng == null) return;
    // Same constant-speed glide as the marker, so the person stays centered while moving.
    moveCamera(camera.current, (c) =>
      c.easeTo({
        center: [fLng, fLat],
        duration: glideForFixNow(followFixAt),
        easing: 'linear',
      }),
    );
  }, [fLat, fLng]);

  const pending = useQuery({
    queryKey: ['pending-locations'],
    // Something waiting while online: try to send it now instead of leaving "Enviando…" up.
    // Only a failed upload counts: fixes waiting their turn go out within seconds by themselves.
    queryFn: async () => {
      if (pendingCount() > 0 && onlineManager.isOnline()) await retryQueue().catch(() => undefined);
      return stuckPendingCount();
    },
    refetchInterval: (query) => ((query.state.data ?? 0) > 0 ? 3_000 : 15_000),
  });
  const conversations = useConversations();
  const unread = totalUnread(conversations.data ?? []);
  const { pending: socialPending } = useSocialInbox(userId);
  const me = members.find((m) => m.user_id === userId);
  const paused = isPaused(me?.sharing_paused_until);
  const selectedMember = members.find((m) => m.user_id === selected) ?? null;
  const followedMember = members.find((m) => m.user_id === following) ?? null;
  const followedName = followedMember?.display_name;

  // Live route from me to them. Stops when they pause or their location goes stale.
  const myLoc = me?.location ?? null;
  const followGone =
    !!followedMember &&
    (!followed || isPaused(followedMember.sharing_paused_until) || isStale(followed.recorded_at));
  const tracking = !!followedMember && !followGone;
  const routeFrom = tracking ? myLoc : null;
  const routeTo = tracking ? followed : null;
  const live = useFollowRoute(routeFrom, routeTo);
  const routeLine = useMemo(() => {
    if (!routeFrom || !routeTo) return null;
    return {
      type: 'Feature' as const,
      properties: {},
      geometry: {
        type: 'LineString' as const,
        coordinates: live.route?.coords ?? straightLine(routeFrom, routeTo),
      },
    };
  }, [routeFrom, routeTo, live.route]);
  // Trips and the meeting point of this circle (D36). Refreshed with the members on any
  // profile change (the server touches the profile row) and once a minute for the estimates.
  const extras = useQuery({
    queryKey: extrasKey(circleId),
    queryFn: () => fetchCircleExtras(circleId),
    staleTime: 15_000,
    refetchInterval: 60_000,
  });
  const meeting = extras.data?.meeting ?? null;
  // "Tu recorrido de hoy" (D35): my own history since midnight, only while I ask for it.
  const [showTrail, setShowTrail] = useState(false);
  const trail = useQuery({
    queryKey: ['my-trail', userId],
    queryFn: () => fetchTrail(userId, startOfToday()),
    enabled: showTrail,
    staleTime: 60_000,
  });
  const trailLine = useMemo(
    () =>
      showTrail && trail.data && trail.data.length > 1
        ? {
            type: 'Feature' as const,
            properties: {},
            geometry: { type: 'LineString' as const, coordinates: trail.data },
          }
        : null,
    [showTrail, trail.data],
  );
  // Positions that are not exact get a ring as wide as their accuracy: the person is somewhere
  // inside, not exactly under the pin (model.ts, RING_FROM_M).
  const accuracyRings = useMemo(() => {
    const features = members.flatMap((m) => {
      const l = m.location;
      if (!l || isPaused(m.sharing_paused_until) || !showsAccuracyRing(l.accuracy_m)) return [];
      return [
        {
          type: 'Feature' as const,
          properties: { color: m.color },
          geometry: {
            type: 'Polygon' as const,
            coordinates: [accuracyRing(l.lat, l.lng, l.accuracy_m as number)],
          },
        },
      ];
    });
    return features.length ? { type: 'FeatureCollection' as const, features } : null;
  }, [members]);
  const trailText = !showTrail
    ? null
    : trail.isPending
      ? 'Cargando tu recorrido de hoy…'
      : trail.data && trail.data.length > 1
        ? `Recorriste ${formatKm(trailMeters(trail.data))} hoy.`
        : 'Hoy todavía no hay recorrido guardado.';
  const eta = routeLine && live.route ? etaText(live.route.duration, live.route.profile) : null;

  // Tell me once when the person I follow stops sharing live.
  const warnedFor = useRef<string | null>(null);
  useEffect(() => {
    if (!following) {
      warnedFor.current = null;
      return;
    }
    if (!followGone || warnedFor.current === following) return;
    warnedFor.current = following;
    haptics.warning();
    Alert.alert(
      `${(followedName ?? 'Esta persona').split(' ')[0]} ya no comparte en vivo`,
      'Ves su última ubicación conocida.',
      [
        { text: 'Seguir viendo' },
        { text: 'Dejar de seguir', style: 'destructive', onPress: () => setFollowing(null) },
      ],
    );
  }, [following, followGone, followedName]);
  const circleName = circles.find((c) => c.id === circleId)?.name ?? 'Círculo';

  const fitAll = () => {
    setFollowing(null);
    setFocus(null);
    if (bounds) moveCamera(camera.current, (c) => c.fitBounds(bounds, { padding: FIT_PADDING }));
  };
  const flyTo = (m: MapMember, zoom = 16) => {
    const l = m.location;
    if (l)
      moveCamera(camera.current, (c) => c.flyTo({ center: [l.lng, l.lat], zoom, duration: 1200 }));
  };
  const pick = (m: MapMember) => {
    setSelected(m.user_id);
    setLevel(2);
    flyTo(m, 15);
  };
  // Tap a person on the map: select them and keep the camera on them while they move.
  // One at a time; tapping the selected one again releases the camera and deselects.
  const toggleFocus = (m: MapMember) => {
    haptics.tap();
    if (selected === m.user_id) {
      setSelected(null);
      setFocus(null);
      setLevel(0);
      return;
    }
    // The camera effect below recenters on the new focus; no extra flight here.
    setSelected(m.user_id);
    setLevel(2);
    setFocus(m.user_id);
  };
  const enterImmersive = () => {
    haptics.tap();
    setPicking(false);
    setSelected(null);
    setFocus(null);
    setLevel(0);
    setImmersive(true);
    // Following someone keeps the camera on them: only frame everyone when not following.
    if (!following && bounds)
      moveCamera(camera.current, (c) => c.fitBounds(bounds, { padding: FIT_PADDING }));
  };
  const closeDetail = () => {
    haptics.tap();
    setSelected(null);
    setFocus(null);
    setLevel(0);
  };

  // The locate/fit buttons ride on top of the sheet and fade out once it covers the map.
  const { height: screenH } = useWindowDimensions();
  const fabStyle = useAnimatedStyle(() => {
    const h = sheetHeight.get();
    return {
      transform: [{ translateY: -h }],
      opacity: h > 0 && h < screenH * 0.55 ? 1 : 0,
    };
  });

  const followPill = followedName ? (
    <FadeInView duration={200} style={styles.followWrap}>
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
        <Text variant="label" color={t.colors.onPrimary} numberOfLines={1} style={styles.shrink}>
          {followGone
            ? `${followedName.split(' ')[0]} ya no comparte`
            : eta
              ? `${followedName.split(' ')[0]} · ${eta}`
              : `Siguiendo a ${followedName.split(' ')[0]}`}
        </Text>
        <Icon name="close" size={16} color={t.colors.onPrimary} />
      </Pressable>
    </FadeInView>
  ) : null;
  const compassFab =
    bearing !== 0 ? (
      <Animated.View entering={FadeIn.duration(160)} exiting={FadeOut.duration(120)}>
        <MapFab
          icon="compass-outline"
          label="Orientar al norte"
          iconRotation={-bearing}
          onPress={() =>
            moveCamera(camera.current, (c) =>
              c.easeTo({ center: viewCenter.current, bearing: 0, duration: 450 }),
            )
          }
        />
      </Animated.View>
    ) : null;
  const locateFab = me?.location ? (
    <MapFab
      icon="locate"
      label="Centrar en mí"
      onPress={() => {
        setFollowing(null);
        flyTo(me);
      }}
    />
  ) : null;
  const exitFab = (
    <MapFab
      icon="contract-outline"
      label="Salir de pantalla completa"
      onPress={() => setImmersive(false)}
    />
  );
  const sheetVisible = !immersive || !!selectedMember;
  useEffect(() => {
    if (!sheetVisible) sheetHeight.set(0);
  }, [sheetVisible, sheetHeight]);

  return (
    <View style={[styles.container, { backgroundColor: t.colors.surfaceAlt }]}>
      <Map
        style={StyleSheet.absoluteFill}
        mapStyle={mapStyleUrl(t.scheme)}
        attribution={false}
        logo={false}
        compass={false}
        onPress={() => {
          setSelected(null);
          setFocus(null);
          setPicking(false);
          setLevel(0);
        }}
        onRegionWillChange={(e) => {
          if (e.nativeEvent.userInteraction) {
            setFollowing(null);
            setFocus(null);
          }
        }}
        onRegionDidChange={(e) => {
          const { bearing, center } = e.nativeEvent;
          viewCenter.current = center;
          setBearing(Math.abs(bearing) < 1 ? 0 : Math.round(bearing));
        }}
        accessibilityLabel="Mapa del círculo"
      >
        <Camera ref={camera} initialViewState={{ center: [-74.08, 4.6], zoom: 3 }} />
        {trailLine ? (
          <GeoJSONSource id="my-trail" data={trailLine}>
            <Layer
              type="line"
              id="my-trail-line"
              layout={{ 'line-cap': 'round', 'line-join': 'round' }}
              paint={{ 'line-color': t.colors.primary, 'line-width': 4, 'line-opacity': 0.55 }}
            />
          </GeoJSONSource>
        ) : null}
        {accuracyRings ? (
          <GeoJSONSource id="accuracy-rings" data={accuracyRings}>
            <Layer
              type="fill"
              id="accuracy-rings-fill"
              paint={{ 'fill-color': ['get', 'color'], 'fill-opacity': 0.14 }}
            />
            <Layer
              type="line"
              id="accuracy-rings-line"
              paint={{ 'line-color': ['get', 'color'], 'line-width': 1.5, 'line-opacity': 0.6 }}
            />
          </GeoJSONSource>
        ) : null}
        {routeLine ? (
          <GeoJSONSource id="follow-route" data={routeLine}>
            <Layer
              type="line"
              id="follow-route-casing"
              layout={{ 'line-cap': 'round', 'line-join': 'round' }}
              paint={{ 'line-color': t.colors.surface, 'line-width': 9, 'line-opacity': 0.9 }}
            />
            <Layer
              type="line"
              id="follow-route-line"
              layout={{ 'line-cap': 'round', 'line-join': 'round' }}
              paint={{
                'line-color': t.colors.primary,
                'line-width': 5,
                ...(live.route ? {} : { 'line-dasharray': [1.5, 1.5] }),
              }}
            />
          </GeoJSONSource>
        ) : null}
        {members.map((m) =>
          m.location ? (
            <GlidingMarker
              key={m.user_id}
              member={m}
              isMe={m.user_id === userId}
              selected={m.user_id === selected}
              onPress={() => toggleFocus(m)}
            />
          ) : null,
        )}
        {meeting ? (
          <Marker
            id="meeting-point"
            lngLat={[meeting.lng, meeting.lat]}
            anchor="bottom"
            accessibilityLabel={`Punto de encuentro: ${meeting.name}`}
          >
            <View
              style={[
                styles.meetingPin,
                { backgroundColor: t.colors.surface, borderColor: t.colors.primary },
              ]}
            >
              <Text style={styles.meetingFlag}>🚩</Text>
            </View>
          </Marker>
        ) : null}
      </Map>

      {immersive ? null : (
        <SafeAreaView edges={['top', 'left', 'right']} style={styles.top} pointerEvents="box-none">
          <View
            pointerEvents="box-none"
            onLayout={(e) => setHeaderBottom(e.nativeEvent.layout.y + e.nativeEvent.layout.height)}
          >
            <MapHeader
              circleName={circleName}
              paused={paused}
              pickerOpen={picking}
              onCircle={() => setPicking((v) => !v)}
              onLive={() =>
                router.push(
                  circleId ? { pathname: '/pause', params: { circle: circleId } } : '/pause',
                )
              }
            />
          </View>
          <View style={styles.side} pointerEvents="box-none">
            {/* The notices share the row with the controls: they narrow, the controls never move
                down, so that column cannot meet the camera buttons above the sheet. */}
            <View style={styles.col} pointerEvents="box-none">
              <MapBanners pending={pending.data ?? 0} />
              <PermissionBanner />
              <ErrorText>{map.error ? toUserMessage(map.error) : null}</ErrorText>
              {followPill}
            </View>
            <View style={styles.controls} pointerEvents="box-none">
              <MapControl
                icon="chatbubbles-outline"
                label="Chats"
                a11yLabel={unread > 0 ? `Chats, ${unread} sin leer` : 'Chats'}
                badge={unread}
                onPress={() => router.push('/chats')}
              />
              <MapControl
                icon="heart-outline"
                label="Amigos"
                a11yLabel={socialPending > 0 ? `Amigos, ${socialPending} pendientes` : 'Amigos'}
                badge={socialPending}
                onPress={() =>
                  router.push(
                    socialPending > 0
                      ? { pathname: '/friends', params: { tab: 'requests' } }
                      : '/friends',
                  )
                }
              />
              <MapControl
                icon="people-circle-outline"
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
      )}

      {/* The menu floats over the map: in the flow it pushed the side controls down onto
            the camera buttons above the sheet. */}
      {!immersive && picking ? (
        <View
          style={[
            styles.picker,
            {
              top: headerBottom + spacing.sm,
              left: spacing.md + insets.left,
              right: spacing.md + CONTROL_WIDTH + spacing.sm + insets.right,
            },
          ]}
          pointerEvents="box-none"
        >
          <CirclePicker
            circles={circles}
            current={circleId}
            onPick={(id) => {
              setPicking(false);
              if (id === circleId) return;
              fittedFor.current = null;
              setSelected(null);
              setFocus(null);
              setFollowing(null);
              onChooseCircle(id);
            }}
            onManage={() => {
              setPicking(false);
              router.push('/circles');
            }}
          />
        </View>
      ) : null}

      {immersive && followPill ? (
        <SafeAreaView edges={['top', 'left', 'right']} style={styles.top} pointerEvents="box-none">
          <View style={styles.side} pointerEvents="box-none">
            <View style={styles.col} pointerEvents="box-none">
              {followPill}
            </View>
          </View>
        </SafeAreaView>
      ) : null}

      {immersive ? (
        selectedMember ? (
          <Animated.View style={[styles.fabs, fabStyle]} pointerEvents="box-none">
            {compassFab}
            {locateFab}
            {exitFab}
          </Animated.View>
        ) : (
          <View
            style={[styles.fabs, { bottom: insets.bottom + spacing.md }]}
            pointerEvents="box-none"
          >
            {exitFab}
          </View>
        )
      ) : (
        <Animated.View style={[styles.fabs, fabStyle]} pointerEvents="box-none">
          {compassFab}
          {locateFab}
          {bounds ? <MapFab icon="earth-outline" label="Ver a todos" onPress={fitAll} /> : null}
          {bounds ? (
            <MapFab icon="scan-outline" label="Pantalla completa" onPress={enterImmersive} />
          ) : null}
        </Animated.View>
      )}

      {sheetVisible ? (
        <MemberSheet
          level={level}
          onLevel={setLevel}
          height={sheetHeight}
          peek={
            selectedMember ? (
              <Animated.View key={`head-${selectedMember.user_id}`} entering={FadeIn.duration(180)}>
                <DetailHeader
                  member={selectedMember}
                  isMe={selectedMember.user_id === userId}
                  onClose={closeDetail}
                />
              </Animated.View>
            ) : (
              <View style={styles.peek}>
                <View style={styles.peekHead}>
                  <View style={styles.flex}>
                    <Text variant="subheading" accessibilityRole="header" numberOfLines={1}>
                      {level > 0 ? 'Miembros del círculo' : membersLabel(members.length)}
                    </Text>
                    <Text variant="caption" tone="muted" numberOfLines={1}>
                      {sharingLabel(members)}
                    </Text>
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={level > 0 ? 'Ocultar la lista' : 'Ver todos los miembros'}
                    hitSlop={8}
                    onPress={() => {
                      haptics.tap();
                      setLevel((l) => (l > 0 ? 0 : 1));
                    }}
                    style={({ pressed }) => [
                      styles.toggle,
                      { backgroundColor: t.colors.primarySoft },
                      pressed && { opacity: 0.8 },
                    ]}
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
                {level > 0 ? null : map.isPending ? (
                  <View style={styles.skeletonRow}>
                    {[0, 1, 2, 3].map((i) => (
                      <View key={i} style={styles.skeletonPerson}>
                        <Skeleton width={56} height={56} rounded={28} />
                        <Skeleton width={40} height={10} />
                      </View>
                    ))}
                  </View>
                ) : (
                  <>
                    {members.length > 1 ? (
                      <AvatarRow
                        members={members}
                        myId={userId}
                        selectedId={selected}
                        onPick={pick}
                      />
                    ) : null}
                    {!bounds ? (
                      <View style={[styles.note, { backgroundColor: t.colors.surfaceAlt }]}>
                        <Icon name="location-outline" size={18} color={t.colors.muted} />
                        <Text variant="caption" tone="muted" style={styles.flex}>
                          Aún nadie de este círculo comparte su ubicación. Aparecerán aquí en cuanto
                          lo hagan.
                        </Text>
                      </View>
                    ) : null}
                  </>
                )}
                {/* Pinned at every level; the list below leaves "me" out so it never shows twice,
                  not even mid-drag while the level still says collapsed. */}
                {me ? (
                  <View style={[styles.meCard, { backgroundColor: t.colors.surfaceAlt }]}>
                    <FocusRow member={me} isMe onPress={() => pick(me)} />
                  </View>
                ) : null}
              </View>
            )
          }
        >
          {selectedMember ? (
            <Animated.View key={`body-${selectedMember.user_id}`} entering={FadeIn.duration(220)}>
              <MemberDetail
                member={selectedMember}
                isMe={selectedMember.user_id === userId}
                from={me?.location ?? null}
                following={following === selectedMember.user_id}
                canFollow={!blockedFollow.has(selectedMember.user_id)}
                circleId={circleId}
                trip={extras.data?.trips.find((x) => x.user_id === selectedMember.user_id) ?? null}
                meeting={meeting}
                trail={trailText}
                onTrail={() => {
                  const next = !showTrail;
                  setShowTrail(next);
                  if (next) void trail.refetch();
                }}
                onCenter={() => {
                  setFollowing(null);
                  flyTo(selectedMember);
                }}
                onFollow={() => {
                  const next = following === selectedMember.user_id ? null : selectedMember.user_id;
                  setFollowing(next);
                  if (next) flyTo(selectedMember);
                }}
              />
            </Animated.View>
          ) : (
            <>
              <MemberList members={members} myId={userId} onPick={pick} hideMe={!!me} />
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  haptics.tap();
                  router.push({ pathname: '/circles/[id]', params: { id: circleId } });
                }}
                style={({ pressed }) => [
                  styles.invite,
                  { borderColor: t.colors.border },
                  pressed && { backgroundColor: t.colors.surfaceAlt },
                ]}
              >
                <GlyphIcon
                  name="person-add-outline"
                  size={20}
                  color={t.colors.primary}
                  bg={t.colors.primarySoft}
                  style={styles.inviteIcon}
                />
                <View style={styles.flex}>
                  <Text variant="bodyStrong">Invitar a alguien</Text>
                  <Text variant="caption" tone="muted">
                    Comparte un código de invitación de {circleName}
                  </Text>
                </View>
                <Icon name="chevron-forward" size={18} color={t.colors.subtle} />
              </Pressable>
            </>
          )}
        </MemberSheet>
      ) : null}
    </View>
  );
}

const FIT_PADDING = { top: 180, bottom: 280, left: 60, right: CONTROL_WIDTH + 48 };

const styles = StyleSheet.create({
  meetingPin: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  meetingFlag: { fontSize: 20, lineHeight: 24 },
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
  col: { flex: 1, gap: spacing.sm },
  followWrap: { alignItems: 'flex-start' },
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
  picker: { position: 'absolute', zIndex: 2 },
  fabs: {
    position: 'absolute',
    right: spacing.md,
    bottom: spacing.sm + 4,
    gap: spacing.sm + 2,
  },
  peek: { gap: spacing.md - 2, paddingBottom: spacing.sm },
  peekHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  toggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    minHeight: 36,
    paddingHorizontal: spacing.sm + 4,
    borderRadius: radius.pill,
  },
  skeletonRow: { flexDirection: 'row', gap: spacing.sm + 4 },
  skeletonPerson: { alignItems: 'center', gap: 6, width: 64 },
  note: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'center',
    padding: spacing.sm + 4,
    borderRadius: radius.md,
  },
  meCard: {
    borderRadius: radius.lg,
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: spacing.xs,
  },
  invite: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 4,
    marginTop: spacing.sm,
    padding: spacing.sm + 4,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderStyle: 'dashed',
  },
  inviteIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
