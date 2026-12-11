import {
  acceptedByExpo,
  buildPushMessages,
  deadTokens,
  PUSH_CHANNEL,
  PUSH_TTL_SECONDS,
} from '../../../supabase/functions/_shared/push-rules';
import { pickRecipients, type Recipient } from '../../../supabase/functions/_shared/notify-rules';

const content = { title: 'Presence', message: 'Nuevo mensaje de Ana', click: 'presence://chats/1' };

describe('direct push messages', () => {
  it('carries the same names-only text as ntfy, one message per device', () => {
    const out = buildPushMessages(['ExponentPushToken[a]', 'ExponentPushToken[b]'], content);
    expect(out).toHaveLength(2);
    expect(out[0]).toMatchObject({
      to: 'ExponentPushToken[a]',
      title: 'Presence',
      body: 'Nuevo mensaje de Ana',
      data: { url: 'presence://chats/1' },
      channelId: PUSH_CHANNEL,
      priority: 'high',
      ttl: PUSH_TTL_SECONDS,
    });
  });

  it('drops only the tokens Expo reports as dead', () => {
    const tokens = ['t1', 't2', 't3'];
    const tickets = [
      { status: 'ok' as const, id: 'x' },
      { status: 'error' as const, details: { error: 'DeviceNotRegistered' } },
      { status: 'error' as const, details: { error: 'MessageRateExceeded' } },
    ];
    expect(deadTokens(tokens, tickets)).toEqual(['t2']);
    expect(deadTokens(tokens, [])).toEqual([]);
  });

  it('falls back to ntfy when Expo accepted nothing', () => {
    expect(acceptedByExpo([{ status: 'ok', id: 'x' }])).toBe(true);
    expect(acceptedByExpo([{ status: 'error' }, { status: 'ok' }])).toBe(true);
    expect(acceptedByExpo([{ status: 'error' }])).toBe(false);
    expect(acceptedByExpo([])).toBe(false);
  });
});

describe('recipients with direct push', () => {
  const base = (user_id: string, over: Partial<Recipient>): Recipient => ({
    user_id,
    muted: false,
    last_read_at: null,
    ntfy_topic: null,
    ...over,
  });

  it('a device alone is enough; muted people are still skipped', () => {
    const out = pickRecipients(
      [
        base('push-only', { push_tokens: ['ExponentPushToken[a]'] }),
        base('ntfy-only', { ntfy_topic: 'presence-x' }),
        base('nothing', {}),
        base('muted', { push_tokens: ['ExponentPushToken[b]'], muted: true }),
      ],
      'sender',
      new Date('2026-12-07T12:00:00Z'),
    );
    expect(out.map((r) => r.user_id)).toEqual(['push-only', 'ntfy-only']);
  });
});
