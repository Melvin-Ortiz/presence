// Load test for the live map (docs/CAPACIDAD-Y-COSTOS.md, "Prueba de carga"). It creates N test
// accounts in circles of 4 on a SEPARATE Supabase project (never production), makes them upload
// locations at the app's pace (src/location/motion.ts) and listen on their private topics, and
// prints errors, upload latency and Broadcast messages received. It deletes the accounts at the end.
//
//   LOAD_URL=https://<test-ref>.supabase.co LOAD_ANON_KEY=... LOAD_SERVICE_KEY=... \
//     USERS=200 MINUTES=3 WATCHED=0.1 MOVING=0.2 node scripts/load-test.mjs
//
// The test project needs the same migrations as production (supabase db push to it first).
import { randomUUID } from 'node:crypto';

import { createClient } from '@supabase/supabase-js';

const PRODUCTION_REF = 'wrmvyvbfglkzdfegicir';
const url = process.env.LOAD_URL ?? '';
const anonKey = process.env.LOAD_ANON_KEY ?? '';
const serviceKey = process.env.LOAD_SERVICE_KEY ?? '';
const users = Number(process.env.USERS ?? 100);
const minutes = Number(process.env.MINUTES ?? 2);
const watchedShare = Number(process.env.WATCHED ?? 0.1);
const movingShare = Number(process.env.MOVING ?? 0.2);

if (!url || !anonKey || !serviceKey) {
  console.error('Set LOAD_URL, LOAD_ANON_KEY and LOAD_SERVICE_KEY of a test project.');
  process.exit(1);
}
if (url.includes(PRODUCTION_REF)) {
  console.error('This is the production project. Use a separate test project.');
  process.exit(1);
}

const admin = createClient(url, serviceKey, { auth: { persistSession: false } });
const run = randomUUID().slice(0, 8);
const stats = { pushOk: 0, pushErr: 0, latencies: [], received: 0, joinErr: 0, watchErr: 0 };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function createPeople() {
  const people = [];
  for (let i = 0; i < users; i++) {
    const email = `load-${run}-${i}@example.com`;
    const password = randomUUID();
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { display_name: `Prueba ${i}` },
    });
    if (error) throw error;
    people.push({ id: data.user.id, email, password });
  }
  // Circles of 4, written with the service key (RLS does not apply to it).
  for (let i = 0; i < people.length; i += 4) {
    const group = people.slice(i, i + 4);
    const { data: circle, error } = await admin
      .from('circles')
      .insert({ name: `Carga ${run} ${i / 4}`, created_by: group[0].id })
      .select('id')
      .single();
    if (error) throw error;
    const rows = group.map((p, j) => ({
      circle_id: circle.id,
      user_id: p.id,
      role: j === 0 ? 'admin' : 'member',
    }));
    const { error: e2 } = await admin.from('circle_members').upsert(rows);
    if (e2) throw e2;
    group.forEach((p) => (p.circle = circle.id));
  }
  return people;
}

async function simulate(person, until) {
  const client = createClient(url, anonKey, { auth: { persistSession: false } });
  const { error } = await client.auth.signInWithPassword(person);
  if (error) throw error;
  const channel = client
    .channel(`loc:${person.id}`, { config: { private: true } })
    .on('broadcast', { event: 'location' }, () => stats.received++)
    .subscribe((status) => {
      if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') stats.joinErr++;
    });
  const moving = Math.random() < movingShare;
  const watcher = Math.random() < watchedShare;
  let watchedUntil = 0;
  let lastWatch = 0;
  let lat = 18.47 + Math.random() / 10;
  const lng = -69.9 + Math.random() / 10;
  while (Date.now() < until) {
    if (watcher && Date.now() - lastWatch > 60_000) {
      lastWatch = Date.now();
      const { error: we } = await client.rpc('watch_circle', { circle: person.circle });
      if (we) stats.watchErr++;
    }
    if (moving) lat += 0.0001;
    const t0 = performance.now();
    const res = await client.rpc('push_location', {
      lat,
      lng,
      accuracy_m: 8,
      speed_mps: moving ? 10 : 0,
      heading: null,
      battery_level: 0.8,
      is_charging: false,
      activity: null,
      recorded_at: new Date().toISOString(),
    });
    stats.latencies.push(performance.now() - t0);
    if (res.error) stats.pushErr++;
    else {
      stats.pushOk++;
      watchedUntil = res.data ? Date.parse(res.data) : 0;
    }
    // The app's pace: every second when watched and moving, 15 s moving, 60 s still.
    const watched = watchedUntil > Date.now();
    await sleep(moving ? (watched ? 1_000 : 15_000) : 60_000);
  }
  await client.removeChannel(channel);
  await client.auth.signOut();
}

function pct(list, p) {
  const s = [...list].sort((a, b) => a - b);
  return s.length ? Math.round(s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))]) : 0;
}

let people = [];
try {
  console.log(`Creating ${users} test accounts…`);
  people = await createPeople();
  const until = Date.now() + minutes * 60_000;
  console.log(`Running for ${minutes} min…`);
  await Promise.all(people.map((p) => simulate(p, until).catch(() => stats.pushErr++)));
  const seconds = minutes * 60;
  console.log(
    JSON.stringify(
      {
        users,
        uploadsPerSecond: Math.round((stats.pushOk / seconds) * 10) / 10,
        uploadErrors: stats.pushErr,
        uploadMs: { p50: pct(stats.latencies, 50), p95: pct(stats.latencies, 95) },
        broadcastReceived: stats.received,
        channelErrors: stats.joinErr,
        watchErrors: stats.watchErr,
      },
      null,
      2,
    ),
  );
} finally {
  console.log('Deleting the test accounts…');
  for (const p of people) await admin.auth.admin.deleteUser(p.id).catch(() => undefined);
  await admin.from('circles').delete().like('name', `Carga ${run} %`);
}
