import type { CircleMember } from '@/lib/types';

import {
  circleEmblem,
  circleInitials,
  createdLabel,
  filterMembers,
  inviteExpiry,
  leaveConsequence,
  memberCountLabel,
  peopleLabel,
} from './presentation';

const m = (
  user_id: string,
  role: 'admin' | 'member',
  joined_at: string,
  name = user_id,
): CircleMember => ({
  user_id,
  role,
  joined_at,
  profile: { id: user_id, display_name: name, avatar_url: null, avatar_emoji: null, color: '#000' },
});

it('pluralizes people', () => {
  expect(peopleLabel(1)).toBe('1 persona');
  expect(peopleLabel(3)).toBe('3 personas');
});

describe('inviteExpiry', () => {
  const now = new Date('2026-12-07T12:00:00Z');
  it('shows hours, then minutes, and null once expired', () => {
    expect(inviteExpiry('2026-12-09T12:00:00Z', now)).toBe('Caduca en 48 h');
    expect(inviteExpiry('2026-12-07T12:20:00Z', now)).toBe('Caduca en 20 min');
    expect(inviteExpiry('2026-12-07T11:59:00Z', now)).toBeNull();
  });
});

describe('leaveConsequence', () => {
  it('warns that the last member deletes the circle', () => {
    expect(leaveConsequence([m('me', 'admin', '2026-01-01')], 'me')).toContain('se eliminará');
  });
  it('names the member who inherits the circle', () => {
    const list = [
      m('me', 'admin', '2026-01-01'),
      m('x', 'member', '2026-01-03', 'Ana'),
      m('y', 'member', '2026-01-02', 'Luis'),
    ];
    expect(leaveConsequence(list, 'me')).toContain('Luis pasará a administrar');
  });
  it('says nothing extra when another admin remains', () => {
    const list = [m('me', 'admin', '2026-01-01'), m('x', 'admin', '2026-01-03')];
    expect(leaveConsequence(list, 'me')).not.toContain('administrar');
  });
});

describe('circle identity', () => {
  it('builds initials from the circle name', () => {
    expect(circleInitials('Familia Pérez')).toBe('FP');
    expect(circleInitials('Probador 🧾')).toBe('PR');
    expect(circleInitials('🧾')).toBe('·');
  });
  it('picks a stable emblem per circle', () => {
    expect(circleEmblem('abc')).toEqual(circleEmblem('abc'));
    expect(circleEmblem('abc')).toHaveLength(2);
  });
  it('labels counts and dates', () => {
    expect(memberCountLabel(1)).toBe('1 miembro');
    expect(memberCountLabel(3)).toBe('3 miembros');
    expect(createdLabel(undefined)).toBeNull();
    expect(createdLabel(new Date(2026, 11, 7).toISOString())).toBe('dic 2026');
  });
  it('searches members ignoring accents', () => {
    const ms = [{ profile: { display_name: 'José' } }, { profile: { display_name: 'Ana' } }];
    expect(filterMembers(ms, 'jose')).toHaveLength(1);
    expect(filterMembers(ms, '')).toHaveLength(2);
  });
});
