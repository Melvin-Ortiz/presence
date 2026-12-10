import { errorKind, toUserMessage } from './errors';

describe('toUserMessage', () => {
  it.each([
    [{ message: 'invalid_invite' }, 'El código no existe, ya se usó o caducó.'],
    [{ message: 'voice_too_large' }, 'La nota de voz pesa demasiado. Grábala más corta.'],
    [{ message: 'voice_empty' }, 'La grabación quedó vacía. Prueba de nuevo.'],
    [{ message: 'invalid_voice_note' }, 'No se pudo enviar la nota de voz. Prueba de nuevo.'],
    [{ message: 'Invalid login credentials' }, 'Correo o contraseña incorrectos.'],
    [{ message: 'User already registered' }, 'Ya existe una cuenta con ese correo.'],
    [
      new TypeError('Network request failed'),
      'Sin conexión. Revisa tu internet y vuelve a intentarlo.',
    ],
    [{ message: 'not_circle_mate' }, 'Solo con tus amigos o tus círculos.'],
    [{ message: 'messages_closed' }, 'Esta persona no recibe mensajes.'],
    [{ message: 'no_members' }, 'Elige al menos una persona.'],
    [new Error('ntfy 429'), 'No se pudo contactar con ntfy. Vuelve a intentarlo.'],
    [new Error('Request timed out'), 'La conexión tardó demasiado. Vuelve a intentarlo.'],
    [new Error('image_too_large'), 'La foto pesa más de 5 MB. Elige otra.'],
    [new Error('image_type_unsupported'), 'Formato de foto no compatible. Usa JPG, PNG o WebP.'],
    [{ message: 'too_many_members' }, 'Un grupo admite hasta 50 personas.'],
    [{ message: 'invalid_location' }, 'No se pudo leer tu ubicación. Prueba de nuevo.'],
    [
      { message: 'new row violates row-level security policy for table "messages"' },
      'No tienes permiso para hacer esto.',
    ],
    [{ message: 'JWT expired' }, 'Tu sesión caducó. Vuelve a iniciar sesión.'],
    ['weird', 'Algo salió mal. Vuelve a intentarlo.'],
    [{ message: 'too_many_attempts' }, 'Demasiados intentos. Espera 15 minutos.'],
    [null, 'Algo salió mal. Vuelve a intentarlo.'],
  ])('maps %p', (input, expected) => {
    expect(toUserMessage(input)).toBe(expected);
  });
});

describe('errorKind', () => {
  it.each([
    [new TypeError('Network request failed'), 'offline'],
    [{ message: 'Request timed out' }, 'offline'],
    [{ message: 'JWT expired' }, 'session'],
    [{ message: 'x', status: 401 }, 'session'],
    [{ message: 'new row violates row-level security policy' }, 'permission'],
    [{ message: 'x', status: 403 }, 'permission'],
    [{ message: 'x', status: 503 }, 'server'],
    [{ message: 'x', code: 'PGRST001' }, 'server'],
    [{ message: 'invalid_invite' }, 'generic'],
    [null, 'generic'],
    ['boom', 'generic'],
  ])('classifies %p', (input, expected) => {
    expect(errorKind(input)).toBe(expected);
  });
});
