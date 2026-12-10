import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useId } from 'react';
import { AppState } from 'react-native';

import { debounce, subscribeWithRecovery } from '@/lib/realtime';
import { supabase } from '@/lib/supabase';

import {
  fetchBlocked,
  fetchCircleRequests,
  fetchFriendRequests,
  fetchFriends,
  friendKeys,
  touchPresence,
} from './api';
import { pendingCount } from './model';

/** Friend requests and circle invitations, refreshed live while mounted. */
export function useSocialInbox(myId: string) {
  const queryClient = useQueryClient();
  const requests = useQuery({ queryKey: friendKeys.requests, queryFn: fetchFriendRequests });
  const circleRequests = useQuery({
    queryKey: friendKeys.circleRequests,
    queryFn: fetchCircleRequests,
  });
  // Unique per mounted hook: the map and the friends screen can both be mounted.
  const instance = useId();
  useEffect(() => {
    if (!myId) return;
    const refresh = debounce(() => {
      void queryClient.invalidateQueries({ queryKey: friendKeys.requests });
      void queryClient.invalidateQueries({ queryKey: friendKeys.friends });
      void queryClient.invalidateQueries({ queryKey: friendKeys.circleRequests });
    }, 500);
    const channel = subscribeWithRecovery(
      supabase
        .channel(`social${instance}`)
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'friendships', filter: `addressee_id=eq.${myId}` },
          refresh,
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'friendships', filter: `requester_id=eq.${myId}` },
          refresh,
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'circle_requests', filter: `user_id=eq.${myId}` },
          refresh,
        ),
      refresh,
    );
    return () => {
      refresh.cancel();
      void supabase.removeChannel(channel);
    };
  }, [queryClient, instance, myId]);
  return {
    requests,
    circleRequests,
    pending: pendingCount(requests.data, circleRequests.data),
  };
}

export function useFriends() {
  return useQuery({ queryKey: friendKeys.friends, queryFn: fetchFriends });
}

export function useBlocked() {
  return useQuery({ queryKey: friendKeys.blocked, queryFn: fetchBlocked });
}

/** Tells friends I'm around: on start and every time the app comes back to the foreground. */
export function usePresenceHeartbeat(myId: string) {
  useEffect(() => {
    if (!myId) return;
    const beat = () => void touchPresence().catch(() => undefined);
    beat();
    const sub = AppState.addEventListener('change', (s) => s === 'active' && beat());
    const timer = setInterval(() => AppState.currentState === 'active' && beat(), 4 * 60_000);
    return () => {
      sub.remove();
      clearInterval(timer);
    };
  }, [myId]);
}
