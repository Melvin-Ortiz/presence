import {
  ageGroup,
  bioError,
  birthYearError,
  normalizeBio,
  normalizeUsername,
  parseBirthYear,
  usernameError,
  usernameStatusLabel,
} from './handle';

const now = new Date('2026-12-10T12:00:00Z');

describe('usernames', () => {
  it('normalizes what people type', () => {
    expect(normalizeUsername('@Fran Núñez')).toBe('frannunez');
    expect(normalizeUsername('ana.maría_88')).toBe('ana.maria_88');
    expect(normalizeUsername('x'.repeat(40))).toHaveLength(24);
  });

  it('explains format problems', () => {
    expect(usernameError('ab')).toMatch(/Mínimo/);
    expect(usernameError('.ana')).toMatch(/punto/);
    expect(usernameError('ana.')).toMatch(/punto/);
    expect(usernameError('an..a')).toMatch(/dos puntos/);
    expect(usernameError('ana_88')).toBeNull();
  });

  it('labels the availability answer', () => {
    expect(usernameStatusLabel('available')).toEqual({ text: 'Disponible', ok: true });
    expect(usernameStatusLabel('taken').ok).toBe(false);
    expect(usernameStatusLabel('reserved').ok).toBe(false);
  });
});

describe('bio', () => {
  it('trims and limits it', () => {
    expect(normalizeBio('   ')).toBeNull();
    expect(normalizeBio('  hola  ')).toBe('hola');
    expect(bioError('x'.repeat(161))).toMatch(/160/);
    expect(bioError('x'.repeat(160))).toBeNull();
  });
});

describe('birth year', () => {
  it('accepts plausible years only', () => {
    expect(parseBirthYear('1995', now)).toBe(1995);
    expect(parseBirthYear('95', now)).toBeNull();
    expect(parseBirthYear('2030', now)).toBeNull();
    expect(parseBirthYear('1900', now)).toBeNull();
  });

  it('enforces the minimum age and stays optional', () => {
    expect(birthYearError('', now)).toBeNull();
    expect(birthYearError('2015', now)).toMatch(/13/);
    expect(birthYearError('2010', now)).toBeNull();
  });

  it('groups ages like the database', () => {
    expect(ageGroup(null, now)).toBe('unknown');
    expect(ageGroup(2010, now)).toBe('minor');
    expect(ageGroup(2008, now)).toBe('unsure');
    expect(ageGroup(2007, now)).toBe('adult');
  });
});
