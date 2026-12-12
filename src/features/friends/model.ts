// Pure rules for friendships (no React, no Supabase): presence wording, relationship actions,
// filtering and the badge count. Unit-tested in model.test.ts.
import { foldText } from '@/features/chat/model';

export type RequestPolicy = 'everyone' | 'friends_of_friends' | 'nobody';
export type MessagePolicy = 'everyone' | 'friends' | 'nobody';
export type ProfileVisibility = 'public' | 'friends' | 'private';

export type PrivacySettings = {
  request_policy: RequestPolicy;
  message_policy: MessagePolicy;
  show_presence: boolean;
  discoverable: boolean;
  profile_visibility: ProfileVisibility;
  /** Product statistics (docs/PLAN-DE-EVENTOS.md). Always off for minors. */
  analytics_enabled: boolean;
  /** Error reports. */
  crash_reports_enabled: boolean;
  /** Circle-mates may follow me on the map (live route). */
  allow_follow: boolean;
};

export const DEFAULT_PRIVACY: PrivacySettings = {
  request_policy: 'everyone',
  message_policy: 'friends',
  show_presence: true,
  discoverable: false,
  profile_visibility: 'friends',
  analytics_enabled: true,
  crash_reports_enabled: true,
  allow_follow: true,
};

/** Relationship with another person, as relationship_with() returns it. */
export type RelationState = 'none' | 'friends' | 'outgoing' | 'incoming' | 'blocked';

export type Friend = {
  user_id: string;
  display_name: string;
  avatar_url: string | null;
  avatar_emoji: string | null;
  color: string;
  status_text: string | null;
  last_seen_at: string | null;
  friends_since: string | null;
};

export type FriendRequest = {
  id: string;
  direction: 'incoming' | 'outgoing';
  user_id: string;
  display_name: string;
  avatar_url: string | null;
  avatar_emoji: string | null;
  color: string;
  created_at: string;
  mutual_friends: number;
};

export type CircleRequest = {
  id: string;
  circle_id: string;
  circle_name: string;
  member_count: number;
  invited_by: string;
  inviter_name: string;
  created_at: string;
};

export type BlockedPerson = {
  user_id: string;
  display_name: string;
  avatar_url: string | null;
  avatar_emoji: string | null;
  color: string;
  blocked_at: string;
};

/** Within this window someone counts as "En línea". */
export const ONLINE_WINDOW_MS = 5 * 60_000;

const MONTHS = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sept',
  'oct',
  'nov',
  'dic',
];

/** "En línea", "Activo hace 12 min", "Activo hace 3 h", "Activo ayer", "Activo el 3 dic". */
export function presenceLabel(lastSeen: string | null | undefined, now: Date): string | null {
  if (!lastSeen) return null;
  const at = new Date(lastSeen);
  const diff = now.getTime() - at.getTime();
  if (Number.isNaN(diff)) return null;
  if (diff < ONLINE_WINDOW_MS) return 'En línea';
  const min = Math.floor(diff / 60_000);
  if (min < 60) return `Activo hace ${min} min`;
  const hours = Math.floor(min / 60);
  if (hours < 24) return `Activo hace ${hours} h`;
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  if (at.getTime() >= startOfToday - 86_400_000) return 'Activo ayer';
  const sameYear = at.getFullYear() === now.getFullYear();
  return `Activo el ${at.getDate()} ${MONTHS[at.getMonth()]}${sameYear ? '' : ` ${at.getFullYear()}`}`;
}

export function isOnline(lastSeen: string | null | undefined, now: Date): boolean {
  if (!lastSeen) return false;
  return now.getTime() - new Date(lastSeen).getTime() < ONLINE_WINDOW_MS;
}

/** Accent- and case-insensitive name filter, online friends first, then by name. */
export function filterFriends(friends: readonly Friend[], query: string, now: Date): Friend[] {
  const q = foldText(query.trim());
  return friends
    .filter((f) => !q || foldText(f.display_name).includes(q))
    .sort(
      (a, b) =>
        Number(isOnline(b.last_seen_at, now)) - Number(isOnline(a.last_seen_at, now)) ||
        a.display_name.localeCompare(b.display_name, 'es'),
    );
}

/** How many things wait for me: incoming friend requests plus circle invitations. */
export function pendingCount(
  requests: readonly FriendRequest[] | undefined,
  circleRequests: readonly CircleRequest[] | undefined,
): number {
  return (
    (requests ?? []).filter((r) => r.direction === 'incoming').length +
    (circleRequests ?? []).length
  );
}

/** The main button on someone's profile for each relationship. */
export function primaryAction(state: RelationState): {
  id: 'add' | 'cancel' | 'accept' | 'message' | 'unblock';
  label: string;
} {
  switch (state) {
    case 'none':
      return { id: 'add', label: 'Agregar' };
    case 'outgoing':
      return { id: 'cancel', label: 'Cancelar solicitud' };
    case 'incoming':
      return { id: 'accept', label: 'Aceptar solicitud' };
    case 'friends':
      return { id: 'message', label: 'Escribir' };
    case 'blocked':
      return { id: 'unblock', label: 'Desbloquear' };
  }
}

/** Short line under the name describing the relationship. */
export function relationLabel(state: RelationState): string | null {
  switch (state) {
    case 'friends':
      return 'Son amigos';
    case 'outgoing':
      return 'Solicitud enviada';
    case 'incoming':
      return 'Quiere ser tu amigo';
    case 'blocked':
      return 'Bloqueado';
    default:
      return null;
  }
}

/** "1 amigo en común", "3 amigos en común"; nothing when there are none. */
export function mutualLabel(n: number): string | null {
  if (n <= 0) return null;
  return n === 1 ? '1 amigo en común' : `${n} amigos en común`;
}

export const REQUEST_POLICY_OPTIONS: { value: RequestPolicy; label: string }[] = [
  { value: 'everyone', label: 'Todos' },
  { value: 'friends_of_friends', label: 'Amigos de amigos' },
  { value: 'nobody', label: 'Nadie' },
];

export function requestPolicyHint(p: RequestPolicy): string {
  switch (p) {
    case 'everyone':
      return 'Cualquiera puede enviarte una solicitud.';
    case 'friends_of_friends':
      return 'Solo con un amigo o un círculo en común.';
    case 'nobody':
      return 'Nadie puede enviarte solicitudes.';
  }
}

export const MESSAGE_POLICY_OPTIONS: { value: MessagePolicy; label: string }[] = [
  { value: 'everyone', label: 'Todos' },
  { value: 'friends', label: 'Conocidos' },
  { value: 'nobody', label: 'Nadie' },
];

export function messagePolicyHint(p: MessagePolicy): string {
  switch (p) {
    case 'everyone':
      return 'Gente nueva te llega como solicitud.';
    case 'friends':
      return 'Solo tus amigos y tus círculos.';
    case 'nobody':
      return 'Nadie te escribe por privado.';
  }
}

/**
 * State of each person for the "Agregar amigos" list, from what the friends screen already
 * loads (no request per person).
 */
export function stateFromLists(
  userId: string,
  friends: readonly Friend[] | undefined,
  requests: readonly FriendRequest[] | undefined,
  blocked: readonly BlockedPerson[] | undefined,
): { state: RelationState; requestId: string | null } {
  if ((blocked ?? []).some((b) => b.user_id === userId))
    return { state: 'blocked', requestId: null };
  if ((friends ?? []).some((f) => f.user_id === userId))
    return { state: 'friends', requestId: null };
  const req = (requests ?? []).find((r) => r.user_id === userId);
  if (req) return { state: req.direction, requestId: req.id };
  return { state: 'none', requestId: null };
}

export const PROFILE_VISIBILITY_OPTIONS: { value: ProfileVisibility; label: string }[] = [
  { value: 'public', label: 'Todos' },
  { value: 'friends', label: 'Conocidos' },
  { value: 'private', label: 'Privado' },
];

export function profileVisibilityHint(v: ProfileVisibility): string {
  switch (v) {
    case 'public':
      return 'Cualquiera ve tu foto y tu bio.';
    case 'friends':
      return 'Tu foto y tu bio, solo para conocidos.';
    case 'private':
      return 'Solo tus amigos y tus círculos te ven.';
  }
}

/** Why the "appear in search" switch is off-limits, or null when it can be used. */
export function discoverBlockedReason(
  age: 'unknown' | 'minor' | 'unsure' | 'adult',
  visibility: ProfileVisibility,
): string | null {
  if (age === 'unknown') return 'Agrega tu año de nacimiento en tu perfil.';
  if (age !== 'adult') return 'Disponible para mayores de edad.';
  if (visibility === 'private') return 'Tu perfil es privado.';
  return null;
}
