import { toUserMessage } from './errors';

describe('toUserMessage', () => {
  it.each([
    [{ message: 'invalid_invite' }, 'El código no existe, ya se usó o caducó.'],
    [{ message: 'Invalid login credentials' }, 'Correo o contraseña incorrectos.'],
    [{ message: 'User already registered' }, 'Ya existe una cuenta con ese correo.'],
    [
      new TypeError('Network request failed'),
      'Sin conexión. Revisa tu internet y vuelve a intentarlo.',
    ],
    ['weird', 'Algo salió mal. Vuelve a intentarlo.'],
    [null, 'Algo salió mal. Vuelve a intentarlo.'],
  ])('maps %p', (input, expected) => {
    expect(toUserMessage(input)).toBe(expected);
  });
});
