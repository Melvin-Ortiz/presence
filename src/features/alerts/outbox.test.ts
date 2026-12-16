import {
  addItem,
  clockText,
  isExpired,
  MAX_ITEMS,
  retryDelay,
  textToSend,
  uuid,
  type OutboxItem,
} from './outbox-rules';

const T0 = new Date(2026, 11, 16, 8, 5).getTime();

function item(over: Partial<OutboxItem> = {}): OutboxItem {
  return {
    id: 'i1',
    event: 'place_arrived',
    target: { kind: 'live' },
    point: null,
    text: '🏠 Llegué a Casa.',
    extra: {},
    at: T0,
    ids: null,
    tries: 0,
    ...over,
  };
}

describe('alerts outbox', () => {
  it('sends the text as is when on time, and says when it happened when late', () => {
    expect(textToSend(item(), T0 + 60_000)).toBe('🏠 Llegué a Casa.');
    expect(textToSend(item(), T0 + 20 * 60_000)).toBe(
      '🏠 Llegué a Casa (a las 8:05 a. m., sin señal).',
    );
    expect(textToSend(item({ text: null }), T0 + 20 * 60_000)).toBeNull();
  });

  it('formats the clock in 12 hours', () => {
    expect(clockText(new Date(2026, 11, 16, 0, 7).getTime())).toBe('12:07 a. m.');
    expect(clockText(new Date(2026, 11, 16, 13, 30).getTime())).toBe('1:30 p. m.');
  });

  it('drops alerts once they are no longer useful, but keeps an SOS for a day', () => {
    expect(isExpired(item(), T0 + 5 * 3_600_000)).toBe(false);
    expect(isExpired(item(), T0 + 7 * 3_600_000)).toBe(true);
    expect(isExpired(item({ event: 'sos' }), T0 + 23 * 3_600_000)).toBe(false);
    expect(isExpired(item({ event: 'arrived' }), T0 + 3 * 3_600_000)).toBe(true);
    // A clock far in the future is not trusted.
    expect(isExpired(item({ at: T0 + 3_600_000 }), T0)).toBe(true);
  });

  it('never drops an SOS to make room', () => {
    let list = [item({ id: 'sos', event: 'sos' })];
    for (let i = 0; i < MAX_ITEMS + 5; i++) list = addItem(list, item({ id: `p${i}` }), T0);
    expect(list).toHaveLength(MAX_ITEMS);
    expect(list[0].id).toBe('sos');
    expect(list[list.length - 1].id).toBe(`p${MAX_ITEMS + 4}`);
  });

  it('backs off between retries up to two minutes', () => {
    expect([1, 2, 3, 10].map(retryDelay)).toEqual([5_000, 10_000, 20_000, 120_000]);
  });

  it('makes v4 UUIDs', () => {
    expect(uuid()).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(uuid()).not.toBe(uuid());
  });
});
