import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { debounce, subscribeWithRecovery } from '@/lib/realtime';
import { supabase } from '@/lib/supabase';
import { fetchHiddenFromMe } from '@/features/hides/api';
import { onLocalFix } from '@/location/local-fix';
import { effectivePause } from '@/location/pause';

import {
  keepNewer,
  localLocation,
  mergeLocation,
  type LiveLocation,
  type MapMember,
} from './model';

const LOCATION_COLUMNS =
  'user_id, lat, lng, accuracy_m, speed_mps, battery_level, is_charging, recorded_at';

/** Refetch while Realtime is connected, in case an event is lost. */
export const LIVE_SAFETY_NET_MS = 15_000;

/** Refetch while Realtime is down, so the map keeps moving without it. */
export const NO_REALTIME_POLL_MS = 2_000;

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
 * Puts each fix of this phone on my own marker as soon as the phone has it. The task only
 * emits while sharing (never while paused), and the server copy replaces it on the next event.
 */
export function useLocalFix(circleId: string | null, userId: string) {
  const queryClient = useQueryClient();
  useEffect(() => {
    if (!circleId) return;
    return onLocalFix((fix) => {
      queryClient.setQueriesData<LiveLocation[]>(
        { queryKey: mapKeys.locations(circleId) },
        (old) => {
          if (!old) return old;
          const mine = old.find((l) => l.user_id === userId) ?? null;
          return mergeLocation(old, localLocation(userId, fix, mine));
        },
      );
    });
  }, [circleId, userId, queryClient]);
}

/** Members with their latest visible location, kept live with Supabase Realtime. */
export function useCircleMap(circleId: string | null) {
  const queryClient = useQueryClient();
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

  useEffect(() => {
    if (!circleId) return;
    const locationsKey = mapKeys.locations(circleId);
    const onLocation = (payload: { new: unknown }) => {
      const row = payload.new as LiveLocation;
      queryClient.setQueriesData<LiveLocation[]>({ queryKey: locationsKey }, (old) =>
        old ? mergeLocation(old, row) : old,
      );
    };
    // Only INSERT/UPDATE: Realtime filters those through RLS, while DELETE events are not
    // filtered and would reveal ids of people outside the circle.
    // Pause, permission or profile changes: refetch members and visibility, once per burst.
    const refresh = debounce(() => {
      void queryClient.invalidateQueries({ queryKey: mapKeys.members(circleId) });
      void queryClient.invalidateQueries({ queryKey: locationsKey });
      void queryClient.invalidateQueries({ queryKey: ['map-extras', circleId] });
    }, 500);
    const channel = supabase
      .channel(`map:${circleId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'live_locations' },
        onLocation,
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'live_locations' },
        onLocation,
      )
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'profiles' }, refresh);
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
  }, [circleId, queryClient]);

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
