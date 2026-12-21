import {
  codeFromText,
  formatInviteCode,
  inviteLink,
  inviteMessage,
  isValidInviteCode,
  normalizeInviteCode,
} from './invite-code';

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

  it('links to the invite page with the bare code', () => {
    expect(inviteLink('abc def')).toBe('https://getpresenceapp.com/unirme/?c=ABCDEF');
  });

  it('shares the code and the link', () => {
    const text = inviteMessage('Familia', 'ABCDEF', 'Caduca en 47 h');
    expect(text).toContain('código ABC DEF');
    expect(text).toContain('Caduca en 47 h, sirve una vez.');
    expect(text).toContain('https://getpresenceapp.com/unirme/?c=ABCDEF');
  });

  it('finds the code in a pasted message, not a word like Presence', () => {
    const text = inviteMessage('Primos', 'XYZ234', 'Caduca en 2 h');
    expect(codeFromText(text)).toBe('XYZ 234');
    expect(codeFromText('Únete a «Casa» en Presence con el código kmn 789.')).toBe('KMN 789');
    expect(codeFromText('https://getpresenceapp.com/unirme/?c=HJK234')).toBe('HJK 234');
    expect(codeFromText('abc def')).toBe('ABC DEF');
    expect(codeFromText('Presence es gratis')).toBeNull();
  });
});
