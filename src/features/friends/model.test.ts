import {
  isRecent,
  isSocialEvent,
  socialNotificationFor,
} from '../../../supabase/functions/_shared/social-rules';
import {
  filterFriends,
  mutualLabel,
  pendingCount,
  presenceLabel,
  primaryAction,
  relationLabel,
  requestPolicyHint,
  stateFromLists,
  type Friend,
  type FriendRequest,
  MESSAGE_POLICY_OPTIONS,
  messagePolicyHint,
} from './model';

const now = new Date('2026-12-11T15:00:00');
const ago = (ms: number) => new Date(now.getTime() - ms).toISOString();
const MIN = 60_000;

function friend(id: string, name: string, lastSeen: string | null = null): Friend {
  return {
    user_id: id,
    display_name: name,
    avatar_url: null,
    avatar_emoji: null,
    color: '#4F46E5',
    status_text: null,
    last_seen_at: lastSeen,
    friends_since: null,
  };
}

function request(id: string, userId: string, direction: FriendRequest['direction']): FriendRequest {
  return {
    id,
    direction,
    user_id: userId,
    display_name: userId,
    avatar_url: null,
    avatar_emoji: null,
    color: '#000',
    created_at: ago(MIN),
    mutual_friends: 0,
  };
}

describe('presenceLabel', () => {
  it('is empty when presence is hidden', () => {
    expect(presenceLabel(null, now)).toBeNull();
  });
  it('reads "En línea" for the last 5 minutes', () => {
    expect(presenceLabel(ago(4 * MIN), now)).toBe('En línea');
  });
  it('counts minutes, then hours', () => {
    expect(presenceLabel(ago(12 * MIN), now)).toBe('Activo hace 12 min');
    expect(presenceLabel(ago(3 * 60 * MIN), now)).toBe('Activo hace 3 h');
  });
  it('says yesterday, then the date', () => {
    expect(presenceLabel(new Date('2026-12-10T08:00:00').toISOString(), now)).toBe('Activo ayer');
    expect(presenceLabel(new Date('2026-12-03T08:00:00').toISOString(), now)).toBe(
      'Activo el 3 dic',
    );
    expect(presenceLabel(new Date('2025-07-03T08:00:00').toISOString(), now)).toBe(
      'Activo el 3 jul 2025',
    );
  });
  it('ignores garbage', () => {
    expect(presenceLabel('nope', now)).toBeNull();
  });
});

describe('filterFriends', () => {
  const list = [
    friend('1', 'Zoe'),
    friend('2', 'Ángela', ago(MIN)),
    friend('3', 'beto'),
    friend('4', 'Carla', ago(2 * MIN)),
  ];
  it('puts online friends first, then by name', () => {
    expect(filterFriends(list, '', now).map((f) => f.display_name)).toEqual([
      'Ángela',
      'Carla',
      'beto',
      'Zoe',
    ]);
  });
  it('matches without accents or case', () => {
    expect(filterFriends(list, 'ange', now).map((f) => f.user_id)).toEqual(['2']);
    expect(filterFriends(list, 'BETO', now).map((f) => f.user_id)).toEqual(['3']);
  });
});

describe('pendingCount', () => {
  it('counts incoming requests and circle invitations, not outgoing', () => {
    const reqs = [request('a', 'u1', 'incoming'), request('b', 'u2', 'outgoing')];
    const circles = [
      {
        id: 'c',
        circle_id: 'x',
        circle_name: 'Casa',
        member_count: 2,
        invited_by: 'u3',
        inviter_name: 'Ana',
        created_at: ago(MIN),
      },
    ];
    expect(pendingCount(reqs, circles)).toBe(2);
    expect(pendingCount(undefined, undefined)).toBe(0);
  });
});

describe('relationship wording', () => {
  it('has one primary action per state', () => {
    expect(primaryAction('none').label).toBe('Agregar');
    expect(primaryAction('outgoing').id).toBe('cancel');
    expect(primaryAction('incoming').id).toBe('accept');
    expect(primaryAction('friends').label).toBe('Escribir');
    expect(primaryAction('blocked').label).toBe('Desbloquear');
  });
  it('labels the relationship', () => {
    expect(relationLabel('none')).toBeNull();
    expect(relationLabel('friends')).toBe('Son amigos');
    expect(relationLabel('incoming')).toBe('Quiere ser tu amigo');
  });
  it('labels mutual friends', () => {
    expect(mutualLabel(0)).toBeNull();
    expect(mutualLabel(1)).toBe('1 amigo en común');
    expect(mutualLabel(4)).toBe('4 amigos en común');
  });
  it('explains each request policy', () => {
    expect(requestPolicyHint('friends_of_friends')).toContain('en común');
    expect(requestPolicyHint('nobody')).toContain('Nadie');
  });
});

describe('stateFromLists', () => {
  const friends = [friend('f', 'F')];
  const reqs = [request('r1', 'in', 'incoming'), request('r2', 'out', 'outgoing')];
  const blocked = [
    {
      user_id: 'b',
      display_name: 'B',
      avatar_url: null,
      avatar_emoji: null,
      color: '#000',
      blocked_at: ago(MIN),
    },
  ];
  it('derives each state without asking the server', () => {
    expect(stateFromLists('f', friends, reqs, blocked).state).toBe('friends');
    expect(stateFromLists('in', friends, reqs, blocked)).toEqual({
      state: 'incoming',
      requestId: 'r1',
    });
    expect(stateFromLists('out', friends, reqs, blocked).state).toBe('outgoing');
    expect(stateFromLists('b', friends, reqs, blocked).state).toBe('blocked');
    expect(stateFromLists('x', friends, reqs, blocked).state).toBe('none');
  });
});

describe('social notifications', () => {
  it('only accepts known events', () => {
    expect(isSocialEvent('friend_request')).toBe(true);
    expect(isSocialEvent('message')).toBe(false);
    expect(isSocialEvent(42)).toBe(false);
  });
  it('only notifies recent events', () => {
    const t = new Date('2026-12-11T12:00:00Z');
    expect(isRecent('2026-12-11T11:55:00Z', t)).toBe(true);
    expect(isRecent('2026-12-11T11:40:00Z', t)).toBe(false);
    expect(isRecent(null, t)).toBe(false);
  });
  it('carries only names and opens the friends screen', () => {
    const n = socialNotificationFor({ event: 'friend_request', actorName: ' Ana ' });
    expect(n.message).toBe('Ana quiere ser tu amigo');
    expect(n.click).toBe('presence://friends');
    expect(socialNotificationFor({ event: 'friend_accepted', actorName: '' }).message).toBe(
      'Alguien aceptó tu solicitud',
    );
    expect(
      socialNotificationFor({ event: 'circle_request', actorName: 'Beto', circleName: 'Casa' })
        .message,
    ).toBe('Beto te invitó a «Casa»');
  });
});

describe('message policy copy', () => {
  it('has a short hint for every option', () => {
    for (const o of MESSAGE_POLICY_OPTIONS) {
      expect(messagePolicyHint(o.value).length).toBeLessThanOrEqual(40);
    }
  });
});
