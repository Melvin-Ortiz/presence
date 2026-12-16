import {
  isFresh,
  notificationFor,
  pickRecipients,
  type Recipient,
} from '../../../supabase/functions/_shared/notify-rules';

const now = new Date('2026-12-07T12:00:00Z');
const r = (user_id: string, over: Partial<Recipient> = {}): Recipient => ({
  user_id,
  muted: false,
  last_read_at: null,
  ntfy_topic: `presence-${user_id}`,
  ...over,
});

describe('notify-message rules', () => {
  it('skips the sender, muted people, people without topic and open chats', () => {
    const out = pickRecipients(
      [
        r('sender'),
        r('muted', { muted: true }),
        r('notopic', { ntfy_topic: null }),
        r('open', { last_read_at: '2026-12-07T11:59:50Z' }),
        r('away', { last_read_at: '2026-12-07T11:00:00Z' }),
        r('never'),
      ],
      'sender',
      now,
    );
    expect(out.map((x) => x.user_id)).toEqual(['away', 'never']);
  });

  it('refuses to notify old messages', () => {
    expect(isFresh('2026-12-07T11:58:00Z', now)).toBe(true);
    expect(isFresh('2026-12-07T11:50:00Z', now)).toBe(false);
  });

  it('never includes the message text', () => {
    expect(
      notificationFor({
        kind: 'text',
        senderName: 'Ana',
        conversationId: 'c1',
        conversationTitle: null,
      }),
    ).toEqual({
      title: 'Presence',
      message: 'Nuevo mensaje de Ana',
      click: 'presence://chats/c1',
      tags: ['speech_balloon'],
    });
    expect(
      notificationFor({
        kind: 'location',
        senderName: ' ',
        conversationId: 'c1',
        conversationTitle: 'Casa',
      }),
    ).toMatchObject({ title: 'Presence · Casa', message: 'Alguien compartió su ubicación' });
    expect(
      notificationFor({
        kind: 'image',
        senderName: 'Beto',
        conversationId: 'c1',
        conversationTitle: null,
      }),
    ).toMatchObject({ message: 'Beto envió una foto', tags: ['camera'] });
    expect(
      notificationFor({
        kind: 'audio',
        senderName: 'Beto',
        conversationId: 'c1',
        conversationTitle: null,
      }),
    ).toMatchObject({ message: 'Beto envió una nota de voz', tags: ['microphone'] });
    expect(
      notificationFor({
        kind: 'sticker',
        senderName: 'Beto',
        conversationId: 'c1',
        conversationTitle: null,
      }),
    ).toMatchObject({ message: 'Beto envió un sticker' });
  });
});

describe('message request notifications', () => {
  it('announces a request without its text and opens the inbox', () => {
    expect(
      notificationFor({
        kind: 'text',
        senderName: 'Fran',
        conversationId: 'c1',
        conversationTitle: null,
        request: true,
      }),
    ).toEqual({
      title: 'Presence',
      message: 'Fran te envió una solicitud de mensaje',
      click: 'presence://chats/requests',
      tags: ['envelope'],
    });
  });
});

describe('location events (D35)', () => {
  const base = {
    kind: 'location',
    senderName: 'Ana',
    conversationId: 'c1',
    conversationTitle: 'Familia',
  };
  it('names SOS, arrivals and low battery without the place name', () => {
    expect(notificationFor({ ...base, payload: { event: 'sos' } })).toMatchObject({
      message: '🚨 Ana pidió ayuda (SOS). Toca para ver dónde está.',
      priority: 5,
    });
    // SOS without a location (no GPS): it cannot promise a place on the map.
    expect(notificationFor({ ...base, kind: 'text', payload: { event: 'sos' } }).message).toBe(
      '🚨 Ana pidió ayuda (SOS). Toca para abrir el chat.',
    );
    expect(notificationFor({ ...base, payload: { event: 'arrived' } }).message).toBe(
      'Ana llegó bien',
    );
    expect(
      notificationFor({ ...base, payload: { event: 'place_arrived', place: 'Casa' } }).message,
    ).toBe('Ana llegó a uno de sus lugares');
    expect(notificationFor({ ...base, payload: { event: 'battery_low' } }).message).toBe(
      'Ana tiene poca batería',
    );
    expect(notificationFor({ ...base, payload: { event: 'trip' } }).message).toBe(
      'Ana va en camino',
    );
    expect(notificationFor({ ...base, payload: { event: 'meeting_point' } }).message).toBe(
      'Ana fijó un punto de encuentro',
    );
    expect(notificationFor({ ...base, payload: { event: 'still' } }).message).toBe(
      'Ana lleva mucho tiempo sin moverse',
    );
    expect(notificationFor({ ...base, payload: { event: 'nope' } }).message).toBe(
      'Ana compartió su ubicación',
    );
  });

  it('an SOS reaches muted and open chats too', () => {
    const now = new Date('2026-12-07T12:00:00Z');
    const people = [
      { user_id: 'me', muted: false, last_read_at: null, ntfy_topic: 't0' },
      { user_id: 'b', muted: true, last_read_at: null, ntfy_topic: 't1' },
      { user_id: 'c', muted: false, last_read_at: now.toISOString(), ntfy_topic: 't2' },
    ];
    expect(pickRecipients(people, 'me', now).map((r) => r.user_id)).toEqual([]);
    expect(pickRecipients(people, 'me', now, true).map((r) => r.user_id)).toEqual(['b', 'c']);
  });
});
