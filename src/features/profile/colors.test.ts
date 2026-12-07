import { COLOR_NAMES, PROFILE_COLORS, avatarPath, colorFor, initials } from './colors';

describe('profile helpers', () => {
  it('computes initials', () => {
    expect(initials('ana maría')).toBe('AM');
    expect(initials('Beto')).toBe('B');
    expect(initials('   ')).toBe('?');
  });

  it('names every color for screen readers and matches the DB format', () => {
    for (const c of PROFILE_COLORS) {
      expect(COLOR_NAMES[c]).toBeTruthy();
      expect(c).toMatch(/^#[0-9A-F]{6}$/);
    }
  });

  it('builds avatar paths inside the user folder', () => {
    expect(avatarPath('u1', 'image/png', 5)).toBe('u1/avatar-5.png');
    expect(avatarPath('u1', 'image/jpeg', 5)).toBe('u1/avatar-5.jpg');
  });
});

describe('colorFor', () => {
  it('is stable and always one of the profile colors', () => {
    expect(colorFor('abc')).toBe(colorFor('abc'));
    for (const id of ['a', 'b', 'conv-1', 'conv-2', '']) {
      expect(PROFILE_COLORS).toContain(colorFor(id));
    }
  });
});
