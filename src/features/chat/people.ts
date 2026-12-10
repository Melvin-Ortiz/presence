import { foldText, type ConversationRow } from './model';

/** Someone who shares at least one circle with me, as the people pickers show them. */
export type Mate = {
  user_id: string;
  display_name: string;
  avatar_url: string | null;
  avatar_emoji: string | null;
  color: string;
  status_text: string | null;
  circles: { id: string; name: string }[];
  /** A friend (social phase 1); friends who share no circle have no circles. */
  friend?: boolean;
};

export type MateRow = {
  user_id: string;
  circle: { id: string; name: string } | null;
  profile: {
    display_name: string;
    avatar_url: string | null;
    avatar_emoji: string | null;
    color: string;
    status_text: string | null;
  } | null;
};

/** One entry per person (a membership row per shared circle), sorted by name. */
export function buildMates(rows: MateRow[]): Mate[] {
  const byId = new Map<string, Mate>();
  for (const row of rows) {
    if (!row.profile) continue;
    let mate = byId.get(row.user_id);
    if (!mate) {
      mate = { user_id: row.user_id, ...row.profile, circles: [] };
      byId.set(row.user_id, mate);
    }
    if (row.circle && !mate.circles.some((c) => c.id === row.circle!.id)) {
      mate.circles.push(row.circle);
    }
  }
  const mates = [...byId.values()];
  for (const m of mates) m.circles.sort((a, b) => a.name.localeCompare(b.name, 'es'));
  return mates.sort((a, b) => a.display_name.localeCompare(b.display_name, 'es'));
}

/** Name search (accent- and case-insensitive) narrowed to one circle when one is chosen. */
export function filterMates(mates: Mate[], query: string, circleId: string | null): Mate[] {
  const q = foldText(query.trim());
  return mates.filter(
    (m) =>
      (!circleId || m.circles.some((c) => c.id === circleId)) &&
      (!q || foldText(m.display_name).includes(q)),
  );
}

/** The circles to filter by, with how many of my mates are in each; only worth it with 2+. */
export function circleFilters(mates: Mate[]): { id: string; name: string; count: number }[] {
  const counts = new Map<string, { id: string; name: string; count: number }>();
  for (const m of mates) {
    for (const c of m.circles) {
      const entry = counts.get(c.id) ?? { ...c, count: 0 };
      entry.count += 1;
      counts.set(c.id, entry);
    }
  }
  return [...counts.values()].sort((a, b) => a.name.localeCompare(b.name, 'es'));
}

/** Direct chats I already have, by the other person's id. */
export function directChats(conversations: ConversationRow[] | undefined) {
  const map = new Map<string, ConversationRow>();
  for (const c of conversations ?? []) {
    if (c.kind === 'direct' && c.member_ids.length === 1) map.set(c.member_ids[0], c);
  }
  return map;
}

/** Up to `limit` people I wrote to most recently, newest first. */
export function recentMates(mates: Mate[], chats: Map<string, ConversationRow>, limit = 3): Mate[] {
  return mates
    .filter((m) => chats.get(m.user_id)?.last_message_at)
    .sort((a, b) =>
      chats.get(b.user_id)!.last_message_at!.localeCompare(chats.get(a.user_id)!.last_message_at!),
    )
    .slice(0, limit);
}

/** The line under a name: their status if they set one, else the circles we share. */
export function mateSubtitle(m: Mate): string {
  if (m.status_text?.trim()) return m.status_text.trim();
  if (m.circles.length === 0) return m.friend ? 'Amigo' : '';
  return m.circles.map((c) => c.name).join(' · ');
}

/**
 * When the picked people are exactly the rest of one circle, that circle already has a chat:
 * returns it so the group screen can offer it instead of a duplicate.
 */
export function circleChatFor(
  picked: string[],
  mates: Mate[],
  conversations: ConversationRow[] | undefined,
): ConversationRow | null {
  if (picked.length === 0) return null;
  const set = new Set(picked);
  for (const c of conversations ?? []) {
    if (c.kind !== 'circle' || !c.circle_id) continue;
    const others = mates.filter((m) => m.circles.some((x) => x.id === c.circle_id));
    if (others.length === set.size && others.every((m) => set.has(m.user_id))) return c;
  }
  return null;
}

export type FriendCard = Omit<Mate, 'circles' | 'friend'>;

/** Circle mates plus friends, one entry per person, sorted by name. */
export function mergeFriends(mates: Mate[], friends: readonly FriendCard[]): Mate[] {
  const byId = new Map(mates.map((m) => [m.user_id, { ...m }]));
  for (const f of friends) {
    const known = byId.get(f.user_id);
    if (known) known.friend = true;
    else byId.set(f.user_id, { ...f, circles: [], friend: true });
  }
  return [...byId.values()].sort((a, b) => a.display_name.localeCompare(b.display_name, 'es'));
}
