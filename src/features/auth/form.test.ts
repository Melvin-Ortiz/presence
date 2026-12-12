import { registerErrors, signInErrors } from './form';

describe('signInErrors', () => {
  it('flags each empty field', () => {
    expect(signInErrors('', '')).toEqual({
      email: 'Escribe tu correo.',
      password: 'Escribe tu contraseña.',
    });
  });
  it('keeps the existing 8-character check before calling the server', () => {
    expect(signInErrors('ana@correo.com', 'x')?.password).toContain('8');
    expect(signInErrors('ana@correo.com', '12345678')).toBeNull();
  });
});

describe('registerErrors', () => {
  const ok = {
    name: 'Ana',
    birthYear: '1995',
    email: 'ana@correo.com',
    password: '12345678',
    confirm: '12345678',
  };
  it('passes a valid form', () => {
    expect(registerErrors(ok)).toBeNull();
  });
  it('keeps the 8-character rule', () => {
    expect(registerErrors({ ...ok, password: '123', confirm: '123' })?.password).toContain('8');
  });
  it('only reports the mismatch once the password itself is valid', () => {
    expect(registerErrors({ ...ok, confirm: '87654321' })?.confirm).toBe(
      'Las contraseñas no coinciden.',
    );
    expect(registerErrors({ ...ok, password: '1', confirm: '2' })?.confirm).toBeUndefined();
  });
  it('asks for the birth year and applies the minimum age', () => {
    expect(registerErrors({ ...ok, birthYear: '' })?.birthYear).toBe(
      'Escribe tu año de nacimiento.',
    );
    expect(registerErrors({ ...ok, birthYear: '19x5' })?.birthYear).toContain('año válido');
    const young = String(new Date().getFullYear() - 5);
    expect(registerErrors({ ...ok, birthYear: young })?.birthYear).toContain('13');
  });
});
