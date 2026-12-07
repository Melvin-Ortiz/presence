import { formatInviteCode, isValidInviteCode, normalizeInviteCode } from './invite-code';

describe('invite codes', () => {
  it('normalizes user input', () => {
    expect(normalizeInviteCode(' abc-def ')).toBe('ABCDEF');
  });

  it('rejects ambiguous characters and wrong lengths', () => {
    expect(isValidInviteCode('ABCDE2')).toBe(true);
    expect(isValidInviteCode('ABCDE0')).toBe(false); // zero
    expect(isValidInviteCode('ABCDEO')).toBe(false); // letter O
    expect(isValidInviteCode('ABCDEI')).toBe(false); // letter I
    expect(isValidInviteCode('ABCDE1')).toBe(false); // one
    expect(isValidInviteCode('ABCDE')).toBe(false);
  });

  it('formats codes in two groups', () => {
    expect(formatInviteCode('abcdef')).toBe('ABC DEF');
  });
});
