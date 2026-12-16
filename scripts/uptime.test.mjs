// node --test scripts/
import assert from 'node:assert/strict';
import test from 'node:test';

import {
  advance,
  checks,
  DOWN_AFTER,
  minutesBetween,
  probe,
  recordIncidents,
  uptime,
} from './uptime.mjs';

const defs = checks('https://x.supabase.co', 'sb_publishable_test');
const allOk = (ms = 100) => defs.map((d) => ({ id: d.id, ok: true, status: 200, ms }));
const failing = (id) =>
  defs.map((d) => ({ id: d.id, ok: d.id !== id, status: d.id === id ? 0 : 200, ms: 100 }));
const at = (min) => new Date(Date.UTC(2026, 11, 11, 10, min)).toISOString();

test('a single failure is not an outage', () => {
  const first = advance(null, {}, defs, allOk(), at(0));
  const second = advance(first.status, first.history, defs, failing('api'), at(5));
  assert.equal(second.status.components.api.state, 'up');
  assert.equal(second.status.components.api.fails, 1);
  assert.equal(second.events.length, 0);
  assert.equal(second.status.overall, 'operational');
});

test(`down after ${DOWN_AFTER} failures in a row, then back up once`, () => {
  let s = advance(null, {}, defs, allOk(), at(0));
  s = advance(s.status, s.history, defs, failing('api'), at(5));
  s = advance(s.status, s.history, defs, failing('api'), at(10));
  assert.equal(s.status.components.api.state, 'down');
  assert.deepEqual(
    s.events.map((e) => e.type),
    ['down'],
  );
  assert.equal(s.status.overall, 'degraded');

  s.status.components.api.issue = 42;
  const still = advance(s.status, s.history, defs, failing('api'), at(15));
  assert.equal(still.events.length, 0, 'no repeated alert while down');

  const back = advance(still.status, still.history, defs, allOk(), at(40));
  assert.equal(back.status.components.api.state, 'up');
  assert.equal(back.events[0].type, 'up');
  assert.equal(back.events[0].issue, 42);
  assert.equal(minutesBetween(back.events[0].since, at(40)), 30);
  assert.equal(back.status.components.api.issue, null);
});

test('three parts down is an outage', () => {
  const ids = ['api', 'auth', 'functions'];
  const bad = defs.map((d) => ({ id: d.id, ok: !ids.includes(d.id), status: 0, ms: 1 }));
  let s = advance(null, {}, defs, bad, at(0));
  s = advance(s.status, s.history, defs, bad, at(5));
  assert.equal(s.status.overall, 'outage');
});

test('history counts checks per day and keeps 90 days', () => {
  const old = { api: { '2026-01-01': { up: 1, total: 1, ms: 5 } } };
  const s = advance(null, old, defs, failing('api'), at(0));
  assert.equal(s.history.api['2026-01-01'], undefined);
  assert.deepEqual(s.history.api['2026-12-11'], { up: 0, total: 1, ms: 0 });
  assert.deepEqual(s.history.map['2026-12-11'], { up: 1, total: 1, ms: 100 });
  assert.equal(uptime({ a: { up: 3, total: 4 }, b: { up: 1, total: 1 } }), 80);
  assert.equal(uptime({}), null);
});

test('status rules per check', () => {
  const byId = Object.fromEntries(defs.map((d) => [d.id, d]));
  assert.equal(byId.functions.ok(401, ''), true);
  assert.equal(byId.functions.ok(503, ''), false);
  assert.equal(byId.functions.ok(0, ''), false);
  assert.equal(byId.push.ok(200, '{"healthy":true}'), true);
  assert.equal(byId.push.ok(200, '{"healthy":false}'), false);
  assert.equal(byId.api.ok(404, ''), false);
});

test('probe turns network errors into a failed result', async () => {
  const boom = async () => {
    throw new Error('offline');
  };
  const r = await probe(defs[0], boom);
  assert.equal(r.ok, false);
  assert.equal(r.status, 0);
  const fine = async () => new Response('{"healthy":true}', { status: 200 });
  const ok = await probe(
    defs.find((d) => d.id === 'push'),
    fine,
  );
  assert.equal(ok.ok, true);
});

test('incidents open when a part goes down and close when it answers again', () => {
  const t0 = '2026-12-10T10:00:00.000Z';
  const t1 = '2026-12-10T10:20:00.000Z';
  let list = recordIncidents([], [{ type: 'down', id: 'api', name: 'Servidor' }], t0);
  assert.deepEqual(list, [{ id: 'api', name: 'Servidor', since: t0, until: null }]);
  list = recordIncidents(list, [{ type: 'up', id: 'api', name: 'Servidor' }], t1);
  assert.equal(list[0].until, t1);
});

test('incidents older than the history window are dropped', () => {
  const old = [
    {
      id: 'api',
      name: 'Servidor',
      since: '2026-01-01T00:00:00.000Z',
      until: '2026-01-01T01:00:00.000Z',
    },
  ];
  assert.deepEqual(recordIncidents(old, [], '2026-12-10T10:00:00.000Z'), []);
});
