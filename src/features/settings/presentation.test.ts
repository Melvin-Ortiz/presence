import { PERMISSION_ORDER } from '@/permissions/catalog';

import { permissionSummary, saverDescription } from './presentation';

describe('permissionSummary', () => {
  it('is neutral until the snapshot is read', () => {
    expect(permissionSummary('android', undefined).tone).toBe('neutral');
  });

  it('names the first missing required permission', () => {
    const s = permissionSummary('android', {});
    expect(s.tone).toBe('warn');
    expect(s.label.startsWith('Falta: ')).toBe(true);
  });

  it('is positive only when everything is granted', () => {
    const all = Object.fromEntries(PERMISSION_ORDER.map((id) => [id, 'granted' as const]));
    expect(permissionSummary('android', all)).toEqual({
      label: 'Todos los permisos están concedidos',
      tone: 'ok',
    });
  });
});

it('describes the saver mode from the real intervals', () => {
  expect(saverDescription()).toBe(
    'Actualiza cada 2 min en vez de cada 15 s. Se activa solo si la batería baja del 15 % y no estás cargando.',
  );
});
