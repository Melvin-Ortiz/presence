import type { ConversationRow } from './model';
import {
  buildMates,
  circleChatFor,
  circleFilters,
  directChats,
  filterMates,
  mateSubtitle,
  mergeFriends,
  recentMates,
  type Mate,
  type MateRow,
} from './people';

const profile = (name: string, status: string | null = null) => ({
  display_name: name,
  avatar_url: null,
  avatar_emoji: null,
  color: '#000',
  status_text: status,
});
const fam = { id: 'c1', name: 'Familia' };
const work = { id: 'c2', name: 'Trabajo' };
const rows: MateRow[] = [
  { user_id: 'u2', circle: fam, profile: profile('Valentina') },
  { user_id: 'u3', circle: fam, profile: profile('Mateo', 'Entrenando') },
  { user_id: 'u3', circle: work, profile: profile('Mateo', 'Entrenando') },
  { user_id: 'u4', circle: work, profile: profile('Ángela') },
  { user_id: 'u5', circle: work, profile: null },
];
const convo = (over: Partial<ConversationRow>): ConversationRow => ({
  id: 'x',
  kind: 'direct',
  title: null,
  circle_id: null,
  circle_name: null,
  last_message_at: null,
  last_body: null,
  last_kind: null,
  last_sender: null,
  unread_count: 0,
  member_ids: [],
  member_names: null,
  ...over,
});

describe('people pickers', () => {
  const mates = buildMates(rows);

  it('merges shared circles per person and sorts by name in Spanish', () => {
    expect(mates.map((m) => m.display_name)).toEqual(['Ángela', 'Mateo', 'Valentina']);
    expect(mates[1].circles.map((c) => c.name)).toEqual(['Familia', 'Trabajo']);
  });

  it('filters by accent-insensitive name and by circle', () => {
    expect(filterMates(mates, 'angela', null).map((m) => m.user_id)).toEqual(['u4']);
    expect(filterMates(mates, '', 'c1').map((m) => m.user_id)).toEqual(['u3', 'u2']);
    expect(filterMates(mates, 'val', 'c2')).toEqual([]);
  });

  it('counts mates per circle', () => {
    expect(circleFilters(mates)).toEqual([
      { id: 'c1', name: 'Familia', count: 2 },
      { id: 'c2', name: 'Trabajo', count: 2 },
    ]);
  });

  it('orders recent direct chats newest first', () => {
    const chats = directChats([
      convo({ id: 'a', member_ids: ['u2'], last_message_at: '2026-12-01T10:00:00Z' }),
      convo({ id: 'b', member_ids: ['u4'], last_message_at: '2026-12-02T10:00:00Z' }),
      convo({
        id: 'g',
        kind: 'group',
        member_ids: ['u3'],
        last_message_at: '2026-12-03T10:00:00Z',
      }),
    ]);
    expect(recentMates(mates, chats).map((m) => m.user_id)).toEqual(['u4', 'u2']);
    expect(chats.has('u3')).toBe(false);
  });

  it('prefers the status over shared circles in the subtitle', () => {
    expect(mateSubtitle(mates[1])).toBe('Entrenando');
    expect(mateSubtitle(mates[0])).toBe('Trabajo');
  });

  it('finds the circle chat when the picked people are the whole circle', () => {
    const list = [convo({ id: 'fam', kind: 'circle', circle_id: 'c1' })];
    expect(circleChatFor(['u2', 'u3'], mates, list)?.id).toBe('fam');
    expect(circleChatFor(['u2'], mates, list)).toBeNull();
    expect(circleChatFor([], mates, list)).toBeNull();
  });
});

describe('mergeFriends', () => {
  const mate = (id: string, name: string): Mate => ({
    user_id: id,
    display_name: name,
    avatar_url: null,
    avatar_emoji: null,
    color: '#000000',
    status_text: null,
    circles: [{ id: 'c', name: 'Casa' }],
  });
  it('adds friends without a circle and marks friends who share one', () => {
    const card = (id: string, name: string) => {
      const { circles: _circles, ...rest } = mate(id, name);
      return rest;
    };
    const merged = mergeFriends(
      [mate('b', 'Beto'), mate('a', 'Ana')],
      [card('a', 'Ana'), card('f', 'Fran')],
    );
    expect(merged.map((m) => [m.user_id, m.friend ?? false, m.circles.length])).toEqual([
      ['a', true, 1],
      ['b', false, 1],
      ['f', true, 0],
    ]);
  });
});
