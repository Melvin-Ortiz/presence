import {
  consentRole,
  isGuardian,
  isRestricted,
  minutesLabel,
  missingFamilyPermissions,
  pauseRequestedText,
  roleLabel,
  turnedAdult,
  type FamilyMembership,
} from './rules';

const child = (restricted: boolean): FamilyMembership => ({
  circle_id: 'c',
  family_role: 'child',
  restricted,
});

describe('family rules', () => {
  it('reads the restriction and the guardian role', () => {
    expect(isRestricted([child(true)])).toBe(true);
    expect(isRestricted([child(false)])).toBe(false);
    expect(isRestricted(undefined)).toBe(false);
    expect(isGuardian([{ circle_id: 'c', family_role: 'guardian', restricted: false }])).toBe(true);
  });

  it('says once that the person turned 18', () => {
    expect(turnedAdult(true, [child(false)])).toBe(true);
    expect(turnedAdult(true, [child(true)])).toBe(false);
    expect(turnedAdult(false, [child(false)])).toBe(false);
    expect(turnedAdult(true, [])).toBe(false);
  });

  it('writes the pause texts', () => {
    expect(minutesLabel(30)).toBe('30 minutos');
    expect(minutesLabel(120)).toBe('2 horas');
    expect(pauseRequestedText(60)).toBe('Le pediste a tus tutores una pausa de 1 hora.');
    expect(roleLabel('guardian')).toBe('Tutor');
    expect(roleLabel(null)).toBeNull();
  });

  it('finds the invite role in the consent error', () => {
    expect(consentRole({ message: 'family_consent_needed', hint: 'guardian' })).toBe('guardian');
    expect(consentRole({ message: 'family_consent_needed', hint: 'child' })).toBe('child');
    expect(consentRole({ message: 'invalid_invite' })).toBeNull();
    expect(consentRole(null)).toBeNull();
  });

  it('lists the missing required permissions on this platform', () => {
    expect(
      missingFamilyPermissions({ location_foreground: 'granted', location_background: 'denied' }, [
        'location_foreground',
        'location_background',
        'notifications',
      ]),
    ).toEqual(['location_background', 'notifications']);
    expect(missingFamilyPermissions({ battery: 'undetermined' }, ['battery'])).toEqual([]);
    expect(missingFamilyPermissions({ battery: 'denied' }, ['battery'])).toEqual(['battery']);
  });
});
