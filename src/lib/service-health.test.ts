import { createServiceHealth, pingServer, PROBE_EVERY_MS } from './service-health';

jest.mock('@/config/env', () => ({
  readPublicEnv: () => ({
    ok: true,
    env: { supabaseUrl: 'https://x.supabase.co', supabasePublishableKey: 'sb_publishable_x' },
  }),
}));

const flush = async () => {
  for (let i = 0; i < 5; i++) await Promise.resolve();
};

describe('service health', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('stays ok when the server answers', async () => {
    const ping = jest.fn().mockResolvedValue(true);
    const h = createServiceHealth(ping, () => true);
    h.suspect();
    expect(h.get()).toBe('checking');
    await flush();
    expect(h.get()).toBe('ok');
    expect(ping).toHaveBeenCalledTimes(1);
    jest.advanceTimersByTime(PROBE_EVERY_MS * 3);
    expect(ping).toHaveBeenCalledTimes(1);
  });

  it('is down after two failed probes and recovers on the first answer', async () => {
    const ping = jest.fn().mockResolvedValue(false);
    const h = createServiceHealth(ping, () => true);
    const seen: string[] = [];
    h.subscribe(() => seen.push(h.get()));
    h.suspect();
    await flush();
    expect(h.get()).toBe('checking');
    h.suspect(); // already probing: no extra request
    expect(ping).toHaveBeenCalledTimes(1);
    jest.advanceTimersByTime(PROBE_EVERY_MS);
    await flush();
    expect(h.get()).toBe('down');
    ping.mockResolvedValue(true);
    jest.advanceTimersByTime(PROBE_EVERY_MS);
    await flush();
    expect(h.get()).toBe('ok');
    expect(seen).toEqual(['checking', 'down', 'ok']);
  });

  it('does nothing while the phone is offline', async () => {
    const ping = jest.fn().mockResolvedValue(false);
    const h = createServiceHealth(ping, () => false);
    h.suspect();
    await flush();
    expect(ping).not.toHaveBeenCalled();
    expect(h.get()).toBe('ok');
  });

  it('counts any answer below 500 as up', async () => {
    const answer = (status: number) =>
      jest.fn().mockResolvedValue({ status }) as unknown as typeof fetch;
    jest.useRealTimers();
    await expect(pingServer(answer(200))).resolves.toBe(true);
    await expect(pingServer(answer(404))).resolves.toBe(true);
    await expect(pingServer(answer(503))).resolves.toBe(false);
    const fail = jest.fn().mockRejectedValue(new Error('offline')) as unknown as typeof fetch;
    await expect(pingServer(fail)).resolves.toBe(false);
    const spy = answer(200);
    await pingServer(spy);
    expect((spy as unknown as jest.Mock).mock.calls[0][0]).toBe(
      'https://x.supabase.co/rest/v1/rpc/status_ping',
    );
  });
});
