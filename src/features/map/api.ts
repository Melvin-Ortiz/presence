import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { useUserId } from '@/features/auth/session';
import { debounce, subscribeWithRecovery } from '@/lib/realtime';
import { supabase } from '@/lib/supabase';
import { fetchHiddenFromMe } from '@/features/hides/api';
import { onBatteryChange, readBattery } from '@/location/battery';
import { onLocalFix } from '@/location/local-fix';
import { effectivePause } from '@/location/pause';

import {
  keepNewer,
  localLocation,
  mergeLocation,
  withLocalBattery,
  type LiveLocation,
  type LocalBattery,
  type MapMember,
} from './model';

const LOCATION_COLUMNS =
  'user_id, lat, lng, accuracy_m, speed_mps, battery_level, is_charging, recorded_at';

/** Refetch while Realtime is connected, in case an event is lost. */
export const LIVE_SAFETY_NET_MS = 15_000;

/**
 * Refetch while Realtime is down, so the map keeps moving without it. Not faster: when Realtime
 * fails for everybody at once, every open map polls the database at this pace.
 */
export const NO_REALTIME_POLL_MS = 5_000;

/**
 * While a circle's map is on screen its members are marked as watched (public.watch_circle, two
 * minutes), so their phones upload every second on the move. Renewed at this pace.
 */
export const WATCH_EVERY_MS = 60_000;

/** Private Broadcast topic where the database sends me the locations I may see. */
export const locationTopic = (userId: string) => `loc:${userId}`;

export const mapKeys = {
  members: (circleId: string) => ['map-members', circleId] as const,
  locations: (circleId: string) => ['map-locations', circleId] as const,
};

type MemberRow = {
  user_id: string;
  /** Pause in this circle only (D33). */
  sharing_paused_until: string | null;
  profile: Omit<MapMember, 'user_id' | 'location'> & { id: string };
};

export async function fetchMapMembers(circleId: string): Promise<Omit<MapMember, 'location'>[]> {
  // Who hides from me (D34): shown "En pausa" like a pause. If the call fails, the map still
  // loads; RLS already keeps their location out.
  const hiding = fetchHiddenFromMe().catch(() => new Map<string, string>());
  const { data, error } = await supabase
    .from('circle_members')
    .select(
      'user_id, sharing_paused_until, profile:profiles(id, display_name, avatar_url, avatar_emoji, status_text, color, sharing_paused_until, permission_status)',
    )
    .eq('circle_id', circleId)
    .order('joined_at');
  if (error) throw error;
  const hidden = await hiding;
  return (data as unknown as MemberRow[])
    .filter((r) => r.profile)
    .map(({ user_id, sharing_paused_until, profile }) => ({
      user_id,
      display_name: profile.display_name,
      avatar_url: profile.avatar_url,
      avatar_emoji: profile.avatar_emoji,
      status_text: profile.status_text,
      color: profile.color,
      // Paused for everyone or only here: the map shows the person "En pausa" either way.
      sharing_paused_until: effectivePause(
        effectivePause(profile.sharing_paused_until, sharing_paused_until),
        hidden.get(user_id),
      ),
      permission_status: profile.permission_status,
    }));
}

/** Circle-mates who turned off "Permitir que me sigan" (the setting itself stays private). */
export async function fetchUnfollowable(circleId: string): Promise<string[]> {
  const { data, error } = await supabase.rpc('unfollowable_members', { circle: circleId });
  if (error) throw error;
  return (data ?? []) as string[];
}

/** RLS returns only circle-mates who are not paused (and the caller). */
export async function fetchLocations(userIds: string[]): Promise<LiveLocation[]> {
  if (userIds.length === 0) return [];
  const { data, error } = await supabase
    .from('live_locations')
    .select(LOCATION_COLUMNS)
    .in('user_id', userIds);
  if (error) throw error;
  return data;
}

/**
 * Puts each fix of this phone on my own marker as soon as the phone has it, with the battery
 * this phone reads, so my own chip is always the real one (not the one the map loaded with).
 * The task only emits while sharing (never while paused), and the server copy replaces it on
 * the next event.
 */
export function useLocalFix(circleId: string | null, userId: string) {
  const queryClient = useQueryClient();
  const battery = useRef<LocalBattery | null>(null);
  useEffect(() => {
    if (!circleId) return;
    const key = { queryKey: mapKeys.locations(circleId) };
    const setBattery = (b: LocalBattery) => {
      battery.current = b;
      queryClient.setQueriesData<LiveLocation[]>(key, (old) =>
        old ? withLocalBattery(old, userId, b) : old,
      );
    };
    let alive = true;
    void readBattery().then((b) => alive && setBattery(b));
    const stopBattery = onBatteryChange((b) => alive && setBattery(b));
    // Coming back to the app: the level may have moved a lot while it was in the background.
    const appState = AppState.addEventListener('change', (s) => {
      if (s === 'active') void readBattery().then((b) => alive && setBattery(b));
    });
    const stopFix = onLocalFix((fix) => {
      queryClient.setQueriesData<LiveLocation[]>(key, (old) => {
        if (!old) return old;
        const mine = old.find((l) => l.user_id === userId) ?? null;
        return mergeLocation(old, localLocation(userId, fix, mine, battery.current));
      });
    });
    return () => {
      alive = false;
      stopBattery();
      appState.remove();
      stopFix();
    };
  }, [circleId, userId, queryClient]);
}

/** Members with their latest visible location, kept live with Supabase Realtime. */
export function useCircleMap(circleId: string | null) {
  const queryClient = useQueryClient();
  const userId = useUserId();
  const members = useQuery({
    queryKey: mapKeys.members(circleId ?? ''),
    queryFn: () => fetchMapMembers(circleId!),
    enabled: !!circleId,
  });
  const ids = members.data?.map((m) => m.user_id) ?? [];
  // Realtime pushes every move. While its channel is down (weak signal, server hiccup) the
  // map asks every few seconds instead, so it never freezes; joined, a slow safety net.
  const [joined, setJoined] = useState(false);
  const locations = useQuery({
    queryKey: [...mapKeys.locations(circleId ?? ''), ids.join(',')],
    queryFn: async ({ queryKey }) =>
      keepNewer(await fetchLocations(ids), queryClient.getQueryData<LiveLocation[]>(queryKey)),
    enabled: !!circleId && members.isSuccess,
    refetchInterval: joined ? LIVE_SAFETY_NET_MS : NO_REALTIME_POLL_MS,
  });

  const idsKey = ids.join(',');
  useEffect(() => {
    if (!circleId || !userId) return;
    const locationsKey = mapKeys.locations(circleId);
    const inCircle = new Set(idsKey.split(','));
    // The topic carries everyone I may see, from all my circles: keep this circle's people.
    const onLocation = ({ payload }: { payload: unknown }) => {
      const row = payload as LiveLocation;
      if (!row?.user_id || !inCircle.has(row.user_id)) return;
      queryClient.setQueriesData<LiveLocation[]>({ queryKey: locationsKey }, (old) =>
        old ? mergeLocation(old, row) : old,
      );
    };
    // Pause, profile or circle changes: refetch members and visibility, once per burst.
    const refresh = debounce(() => {
      void queryClient.invalidateQueries({ queryKey: mapKeys.members(circleId) });
      void queryClient.invalidateQueries({ queryKey: locationsKey });
      void queryClient.invalidateQueries({ queryKey: ['map-extras', circleId] });
    }, 500);
    // The database decides who receives each location (private.location_viewers, the same rule
    // as RLS) and sends it to this private topic, which only I can join.
    const channel = supabase
      .channel(locationTopic(userId), { config: { private: true } })
      .on('broadcast', { event: 'location' }, onLocation)
      .on('broadcast', { event: 'refresh' }, refresh);
    subscribeWithRecovery(
      channel,
      refresh,
      () => setJoined(true),
      () => setJoined(false),
    );
    // Back from the background: the socket may have died silently, so catch up at once.
    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'active') void queryClient.invalidateQueries({ queryKey: locationsKey });
    });
    return () => {
      refresh.cancel();
      appState.remove();
      setJoined(false);
      void supabase.removeChannel(channel);
    };
  }, [circleId, userId, idsKey, queryClient]);

  // Somebody is looking: the circle's phones upload every second while this map is on screen.
  useEffect(() => {
    if (!circleId) return;
    const watch = () => {
      if (AppState.currentState !== 'active') return;
      void supabase.rpc('watch_circle', { circle: circleId }).then(() => undefined);
    };
    watch();
    const timer = setInterval(watch, WATCH_EVERY_MS);
    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'active') watch();
    });
    return () => {
      clearInterval(timer);
      appState.remove();
    };
  }, [circleId]);

  const byUser = new Map((locations.data ?? []).map((l) => [l.user_id, l]));
  const data: MapMember[] | undefined = members.data?.map((m) => ({
    ...m,
    location: byUser.get(m.user_id) ?? null,
  }));
  return {
    data,
    isPending: members.isPending,
    error: members.error ?? locations.error,
  };
}
