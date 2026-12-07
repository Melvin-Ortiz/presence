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
    [{ message: 'not_circle_mate' }, 'Solo puedes escribir a personas de tus círculos.'],
    [{ message: 'no_members' }, 'Elige al menos una persona.'],
    [new Error('ntfy 429'), 'No se pudo contactar con ntfy. Vuelve a intentarlo.'],
    [new Error('Request timed out'), 'La conexión tardó demasiado. Vuelve a intentarlo.'],
    [new Error('image_too_large'), 'La foto pesa más de 5 MB. Elige otra.'],
    [new Error('image_type_unsupported'), 'Formato de foto no compatible. Usa JPG, PNG o WebP.'],
    ['weird', 'Algo salió mal. Vuelve a intentarlo.'],
    [null, 'Algo salió mal. Vuelve a intentarlo.'],
  ])('maps %p', (input, expected) => {
    expect(toUserMessage(input)).toBe(expected);
  });
});
