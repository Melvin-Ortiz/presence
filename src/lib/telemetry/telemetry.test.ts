import { readFileSync } from 'fs';
import { join } from 'path';

import { bucket, cleanProps, EVENT_PROPS } from './catalog';
import { createTelemetry, SESSION_GAP_MS, type QueuedError, type QueuedEvent } from './core';
import { fingerprintOf, normalizeMessage, scrub, topFrames } from './fingerprint';

function memoryStorage() {
  const data = new Map<string, string>();
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  };
}

function setup() {
  let now = Date.parse('2026-12-11T10:00:00Z');
  let id = 0;
  const sentEvents: QueuedEvent[][] = [];
  const sentErrors: QueuedError[][] = [];
  const storage = memoryStorage();
  const deps = {
    now: () => now,
    randomId: () => `session-${++id}`,
    storage,
    sendEvents: jest.fn(async (e: QueuedEvent[]) => void sentEvents.push(e)),
    sendErrors: jest.fn(async (e: QueuedError[]) => void sentErrors.push(e)),
  };
  const t = createTelemetry(deps);
  return { t, deps, sentEvents, sentErrors, storage, advance: (ms: number) => (now += ms) };
}

describe('catalog', () => {
  it('matches private.event_catalog in the migration', () => {
    const sql = readFileSync(
      join(__dirname, '../../../supabase/migrations/20261215000000_telemetry.sql'),
      'utf8',
    );
    const rows = [...sql.matchAll(/\('([a-z_]+)', '\{([a-z_,]*)\}', '/g)].map((m) => [
      m[1],
      m[2] ? m[2].split(',') : [],
    ]);
    expect(Object.fromEntries(rows)).toEqual(
      Object.fromEntries(Object.entries(EVENT_PROPS).map(([k, v]) => [k, [...v]])),
    );
  });

  it('keeps only catalogued, short, scalar properties', () => {
    expect(
      cleanProps('message_sent', { kind: 'text', body: 'hola', chat_kind: 'x'.repeat(41) }),
    ).toEqual({ kind: 'text' });
    expect(cleanProps('perf_screen_load', { screen: 'map', ms: 123.456 })).toEqual({
      screen: 'map',
      ms: 123.46,
    });
    expect(cleanProps('setting_changed', { setting: { nested: true } })).toEqual({});
  });

  it('buckets counts so a number never singles someone out', () => {
    expect([0, 1, 3, 12, 400].map(bucket)).toEqual(['0', '1', '2-5', '6-20', '21+']);
  });
});

describe('fingerprint', () => {
  it('scrubs emails, tokens, phone numbers and query strings', () => {
    const out = scrub(
      'fail ana@example.com eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.sig +1 809 555 1234 https://x.io/a?token=abc',
      300,
    );
    expect(out).not.toMatch(/ana@|eyJ|555|token=abc/);
    expect(out).toContain('<email>');
  });

  it('groups the same bug across ids, numbers and releases', () => {
    const a = fingerprintOf(
      'TypeError',
      'Cannot read 3f2a1b4c-0000-4000-8000-000000000001 at 12',
      'TypeError\n    at renderRow (index.bundle:1:2345)\n    at map (index.bundle:1:999)',
    );
    const b = fingerprintOf(
      'TypeError',
      'Cannot read 9a9a9a9a-0000-4000-8000-000000000002 at 99',
      'TypeError\n    at renderRow (index.bundle:7:11)\n    at map (index.bundle:3:1)',
    );
    expect(a).toBe(b);
    expect(a).toMatch(/^[0-9a-z]{6,64}$/);
    expect(fingerprintOf('TypeError', 'Other thing')).not.toBe(a);
  });

  it('normalizes messages and frames', () => {
    expect(normalizeMessage('row 12 of 0xff')).toBe('row # of <hex>');
    expect(topFrames('Error: x\n    at foo (a.js:1:2)\n    at bar (b.js:3:4)')).toEqual([
      'at foo',
      'at bar',
    ]);
  });
});

describe('telemetry client', () => {
  it('waits for consent and a session before sending events', async () => {
    const { t, deps, sentEvents } = setup();
    t.foreground(true);
    await t.flush();
    expect(deps.sendEvents).not.toHaveBeenCalled();
    t.setUser('u1');
    t.setConsent({ analytics: true, crashReports: true });
    await t.flush();
    expect(sentEvents.flat().map((e) => e.name)).toEqual(['session_started', 'app_opened']);
    expect(t.queued.events).toBe(0);
  });

  it('drops events when analytics is off', async () => {
    const { t, deps } = setup();
    t.setUser('u1');
    t.track('map_viewed');
    t.setConsent({ analytics: false, crashReports: true });
    t.track('map_viewed');
    await t.flush();
    expect(deps.sendEvents).not.toHaveBeenCalled();
    expect(t.queued.events).toBe(0);
  });

  it('never sends one person’s events as the next person’s', async () => {
    const { t, deps } = setup();
    t.setUser('u1');
    t.track('map_viewed');
    t.setUser('u2');
    t.setConsent({ analytics: true, crashReports: true });
    await t.flush();
    expect(deps.sendEvents).not.toHaveBeenCalled();
  });

  it('starts a new session after 30 minutes away', () => {
    const { t, advance } = setup();
    t.foreground(true);
    const first = t.sessionId;
    advance(10 * 60 * 1000);
    t.foreground(false);
    expect(t.sessionId).toBe(first);
    t.background();
    advance(SESSION_GAP_MS + 1);
    t.foreground(false);
    expect(t.sessionId).not.toBe(first);
  });

  it('keeps the queue when sending fails, and survives a restart', async () => {
    const { t, deps, storage } = setup();
    t.setUser('u1');
    t.setConsent({ analytics: true, crashReports: true });
    deps.sendEvents.mockRejectedValueOnce(new Error('offline'));
    t.track('map_viewed');
    await t.flush();
    expect(t.queued.events).toBe(1);
    const again = createTelemetry({ ...deps, storage });
    expect(again.queued.events).toBe(1);
  });

  it('reports errors signed out, once a minute per error, and respects the switch', async () => {
    const { t, sentErrors, advance } = setup();
    const boom = new Error('boom ana@example.com');
    t.captureError(boom, { source: 'global', fatal: true });
    t.captureError(boom, { source: 'global' });
    await t.flush();
    expect(sentErrors.flat()).toHaveLength(1);
    expect(sentErrors[0]?.[0]?.message).not.toContain('ana@');
    expect(sentErrors[0]?.[0]?.fatal).toBe(true);
    advance(61_000);
    t.captureError(boom);
    t.setConsent({ analytics: true, crashReports: false });
    t.captureError(new Error('other'));
    await t.flush();
    expect(sentErrors.flat()).toHaveLength(1);
  });
});
