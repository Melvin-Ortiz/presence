import {
  validateCircleName,
  validateDisplayName,
  validateEmail,
  validatePassword,
} from './validation';

describe('validation', () => {
  it('validates emails', () => {
    expect(validateEmail('')).toBe('Escribe tu correo.');
    expect(validateEmail('ana@')).toBe('Ese correo no parece válido.');
    expect(validateEmail(' ana@example.com ')).toBeNull();
  });

  it('requires 8+ character passwords', () => {
    expect(validatePassword('1234567')).toMatch(/al menos 8/);
    expect(validatePassword('12345678')).toBeNull();
  });

  it('validates display names', () => {
    expect(validateDisplayName('   ')).toBe('Escribe tu nombre.');
    expect(validateDisplayName('a'.repeat(41))).toMatch(/hasta 40/);
    expect(validateDisplayName(' Ana ')).toBeNull();
  });

  it('validates circle names', () => {
    expect(validateCircleName('')).toMatch(/nombre/);
    expect(validateCircleName('Nosotros')).toBeNull();
  });
});
