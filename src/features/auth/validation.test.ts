import {
  passwordStrength,
  validateCircleName,
  validateDisplayName,
  validateEmail,
  validateNewPassword,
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

describe('validateNewPassword', () => {
  it('needs a valid password typed twice', () => {
    expect(validateNewPassword('corta', 'corta')).toMatch(/al menos/);
    expect(validateNewPassword('suficiente1', 'suficiente2')).toBe('Las contraseñas no coinciden.');
    expect(validateNewPassword('suficiente1', 'suficiente1')).toBeNull();
  });
});

describe('passwordStrength', () => {
  it('grades length and character variety', () => {
    expect(passwordStrength('abc').score).toBe(0);
    expect(passwordStrength('abcdefgh')).toEqual({ score: 1, label: 'Aceptable' });
    expect(passwordStrength('abcdefgh12')).toEqual({ score: 2, label: 'Buena' });
    expect(passwordStrength('Abcdefgh12!x')).toEqual({ score: 3, label: 'Fuerte' });
  });
});
