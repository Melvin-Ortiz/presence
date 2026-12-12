// Friendships, blocks, privacy settings and circle invitations. Every write is an RPC that
// enforces the rules in the database (supabase/migrations/20261211000000_social_friends.sql).
import { supabase } from '@/lib/supabase';

import type {
  BlockedPerson,
  CircleRequest,
  Friend,
  FriendRequest,
  PrivacySettings,
  RelationState,
} from './model';
import { bucket, track } from '@/lib/telemetry';

export const friendKeys = {
  friends: ['friends'] as const,
  requests: ['friend-requests'] as const,
  circleRequests: ['circle-requests'] as const,
  search: (q: string) => ['people-search', q] as const,
  profile: (id: string) => ['people-profile', id] as const,
  blocked: ['blocked'] as const,
  privacy: ['privacy-settings'] as const,
  relationship: (id: string) => ['relationship', id] as const,
  person: (id: string) => ['person', id] as const,
};

type SocialEvent = 'friend_request' | 'friend_accepted' | 'circle_request';

/** Fire-and-forget push through ntfy; a failure never undoes the action. */
function notify(event: SocialEvent, id: string) {
  supabase.functions
    .invoke('notify-social', { method: 'POST', body: { event, id } })
    .catch(() => undefined);
}

export async function fetchFriends(): Promise<Friend[]> {
  const { data, error } = await supabase.rpc('list_friends');
  if (error) throw error;
  return (data ?? []) as Friend[];
}

export async function fetchFriendRequests(): Promise<FriendRequest[]> {
  const { data, error } = await supabase.rpc('list_friend_requests');
  if (error) throw error;
  return (data ?? []) as FriendRequest[];
}

export async function fetchCircleRequests(): Promise<CircleRequest[]> {
  const { data, error } = await supabase.rpc('list_circle_requests');
  if (error) throw error;
  return (data ?? []) as CircleRequest[];
}

export async function fetchBlocked(): Promise<BlockedPerson[]> {
  const { data, error } = await supabase.rpc('list_blocked');
  if (error) throw error;
  return (data ?? []) as BlockedPerson[];
}

export async function fetchRelationship(
  userId: string,
): Promise<{ state: RelationState; requestId: string | null }> {
  const { data, error } = await supabase.rpc('relationship_with', { other: userId });
  if (error) throw error;
  const row = (data as { state: RelationState; request_id: string | null }[] | null)?.[0];
  return { state: row?.state ?? 'none', requestId: row?.request_id ?? null };
}

/** Returns 'accepted' when they had already asked me (crossing requests). */
export async function sendFriendRequest(userId: string): Promise<'pending' | 'accepted'> {
  const { data, error } = await supabase.rpc('send_friend_request', { target: userId });
  if (error) throw error;
  const result = data as { status: 'pending' | 'accepted'; id: string };
  track(result.status === 'accepted' ? 'friend_request_accepted' : 'friend_request_sent');
  notify(result.status === 'accepted' ? 'friend_accepted' : 'friend_request', result.id);
  return result.status;
}

export async function respondFriendRequest(requestId: string, accept: boolean) {
  const { error } = await supabase.rpc('respond_friend_request', {
    request: requestId,
    accept,
  });
  if (error) throw error;
  if (accept) {
    notify('friend_accepted', requestId);
    track('friend_request_accepted');
  }
}

export async function cancelFriendRequest(requestId: string) {
  const { error } = await supabase.rpc('cancel_friend_request', { request: requestId });
  if (error) throw error;
}

export async function removeFriend(userId: string) {
  const { error } = await supabase.rpc('remove_friend', { other: userId });
  if (error) throw error;
}

export async function blockUser(userId: string) {
  const { error } = await supabase.rpc('block_user', { other: userId });
  if (error) throw error;
  track('user_blocked');
}

export async function unblockUser(userId: string) {
  const { error } = await supabase.rpc('unblock_user', { other: userId });
  if (error) throw error;
}

export async function fetchPrivacySettings(): Promise<PrivacySettings> {
  const { data, error } = await supabase
    .from('privacy_settings')
    .select(
      'request_policy, message_policy, show_presence, discoverable, profile_visibility, analytics_enabled, crash_reports_enabled, allow_follow',
    )
    .single();
  if (error) throw error;
  return data as PrivacySettings;
}

export async function updatePrivacySettings(userId: string, changes: Partial<PrivacySettings>) {
  const { error } = await supabase.from('privacy_settings').update(changes).eq('user_id', userId);
  if (error) throw error;
}

/** Marks me as active; the server writes at most once every 2 minutes. */
export async function touchPresence() {
  const { error } = await supabase.rpc('touch_presence');
  if (error) throw error;
}

/** Push to each friend just invited (the RPC returns how many were new). */
async function notifyCircleInvites(circleId: string, userId: string) {
  const { data } = await supabase
    .from('circle_requests')
    .select('id')
    .eq('circle_id', circleId)
    .eq('invited_by', userId)
    .is('notified_at', null);
  for (const r of data ?? []) notify('circle_request', r.id);
}

export async function inviteFriendsToCircle(
  circleId: string,
  myId: string,
  members: string[],
): Promise<number> {
  const { data, error } = await supabase.rpc('invite_friends_to_circle', {
    circle: circleId,
    members,
  });
  if (error) throw error;
  void notifyCircleInvites(circleId, myId);
  return data as number;
}

export async function createCircleWithFriends(
  name: string,
  myId: string,
  members: string[],
): Promise<string> {
  const { data, error } = await supabase.rpc('create_circle_with_friends', {
    name: name.trim(),
    members,
  });
  if (error) throw error;
  const circleId = data as string;
  track('circle_created', { from_friends: true, members: bucket(members.length + 1) });
  if (members.length > 0) void notifyCircleInvites(circleId, myId);
  return circleId;
}

/** Accepting returns the circle id; declining returns null. */
export async function respondCircleRequest(
  requestId: string,
  accept: boolean,
): Promise<string | null> {
  const { data, error } = await supabase.rpc('respond_circle_request', {
    request: requestId,
    accept,
  });
  if (error) throw error;
  return (data as string | null) ?? null;
}

export type PendingInvite = {
  id: string;
  user_id: string;
  created_at: string;
  profile: {
    display_name: string;
    avatar_url: string | null;
    avatar_emoji: string | null;
    color: string;
  } | null;
};

/** Invitations still waiting in a circle (admins only, by RLS). */
export async function fetchPendingCircleInvites(circleId: string): Promise<PendingInvite[]> {
  const { data, error } = await supabase
    .from('circle_requests')
    .select(
      'id, user_id, created_at, profile:profiles!circle_requests_user_id_fkey(display_name, avatar_url, avatar_emoji, color)',
    )
    .eq('circle_id', circleId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data as unknown as PendingInvite[];
}

export async function cancelCircleRequest(requestId: string) {
  const { error } = await supabase.rpc('cancel_circle_request', { request: requestId });
  if (error) throw error;
}

export type SearchResult = {
  id: string;
  username: string | null;
  display_name: string;
  avatar_url: string | null;
  avatar_emoji: string | null;
  color: string;
  mutual_friends: number;
  relationship: RelationState;
};

export const SEARCH_PAGE = 20;
export const SEARCH_MAX_PAGES = 5;

/** People who opted into search (server side: adults only, no blocks, rate limited). */
export async function searchPeople(query: string, page: number): Promise<SearchResult[]> {
  const { data, error } = await supabase.rpc('search_people', { query, page });
  if (error) throw error;
  const rows = (data ?? []) as SearchResult[];
  if (page === 0) track('search_performed', { results: bucket(rows.length) });
  return rows;
}

export type PublicProfile = {
  id: string;
  username: string | null;
  display_name: string;
  avatar_url: string | null;
  avatar_emoji: string | null;
  color: string;
  status_text: string | null;
  bio: string | null;
  visibility: 'public' | 'friends' | 'private';
  full_view: boolean;
  relationship: RelationState | 'me';
  request_id: string | null;
  mutual_friends: number;
  shared_circles: number;
  message_permission: 'allowed' | 'request' | 'closed' | 'blocked';
};

/** Someone's profile as their privacy settings allow me to see it (not_found if blocked). */
export async function fetchPublicProfile(userId: string): Promise<PublicProfile> {
  const { data, error } = await supabase.rpc('get_profile', { target: userId });
  if (error) throw error;
  const row = (data as PublicProfile[])[0];
  if (!row) throw new Error('not_found');
  return row;
}
