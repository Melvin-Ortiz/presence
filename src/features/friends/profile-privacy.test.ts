import { discoverBlockedReason, profileVisibilityHint, PROFILE_VISIBILITY_OPTIONS } from './model';

describe('discoverBlockedReason', () => {
  it('asks for the birth year first', () => {
    expect(discoverBlockedReason('unknown', 'friends')).toMatch(/año de nacimiento/);
  });
  it('keeps minors and the 18-year edge out of search', () => {
    expect(discoverBlockedReason('minor', 'public')).toMatch(/mayores/);
    expect(discoverBlockedReason('unsure', 'public')).toMatch(/mayores/);
  });
  it('blocks a private profile', () => {
    expect(discoverBlockedReason('adult', 'private')).toMatch(/privado/);
  });
  it('allows adults with a visible profile', () => {
    expect(discoverBlockedReason('adult', 'friends')).toBeNull();
    expect(discoverBlockedReason('adult', 'public')).toBeNull();
  });
});

describe('profile visibility copy', () => {
  it('has a short hint for every option', () => {
    for (const o of PROFILE_VISIBILITY_OPTIONS) {
      expect(profileVisibilityHint(o.value).length).toBeLessThanOrEqual(40);
    }
  });
});
