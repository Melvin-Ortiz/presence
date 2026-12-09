import { buildGallery, monthLabel, senderOptions } from './gallery';
import type { Message } from './model';

const photo = (id: string, sender: string, iso: string): Message => ({
  id,
  conversation_id: 'c',
  sender_id: sender,
  kind: 'image',
  body: null,
  payload: { path: `c/${sender}-${id}.jpg` },
  created_at: iso,
  deleted_at: null,
  reply_to: null,
});

const NOW = new Date('2026-12-09T12:00:00');
const P = [
  photo('1', 'me', '2026-12-08T10:00:00'),
  photo('2', 'ana', '2026-12-02T10:00:00'),
  photo('3', 'ana', '2026-12-01T10:00:00'),
  photo('4', 'leo', '2026-11-20T10:00:00'),
];

describe('monthLabel', () => {
  it('says "Este mes" for the current month', () => {
    expect(monthLabel('2026-12-01T10:00:00', NOW)).toBe('Este mes');
    expect(monthLabel('2026-11-20T10:00:00', NOW)).toBe('Noviembre 2026');
  });
});

describe('buildGallery', () => {
  it('splits months into rows', () => {
    const items = buildGallery(P, 2, NOW);
    expect(items.map((i) => i.type)).toEqual(['month', 'row', 'row', 'month', 'row']);
    expect(items[0]).toMatchObject({ label: 'Este mes', count: 3 });
    expect(items[2].type === 'row' && items[2].photos.map((p) => p.id)).toEqual(['3']);
  });
});

describe('senderOptions', () => {
  const names = new Map([
    ['ana', 'Ana Ruiz'],
    ['leo', 'Leo Paz'],
  ]);
  it('lists everyone, you, then others by count', () => {
    expect(senderOptions(P, 'me', names)).toEqual([
      { value: 'all', label: 'Todas', count: 4 },
      { value: 'me', label: 'Tuyas', count: 1 },
      { value: 'ana', label: 'Ana', count: 2 },
      { value: 'leo', label: 'Leo', count: 1 },
    ]);
  });
  it('offers nothing when one person sent them all', () => {
    expect(senderOptions(P.slice(1, 3), 'me', names)).toEqual([]);
  });
});
