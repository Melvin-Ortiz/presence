// Uptime monitor for the public status page (docs/INCIDENTES.md).
// Run by .github/workflows/uptime.yml every 5 minutes:
//   node scripts/uptime.mjs <data-dir>
// Reads and writes <data-dir>/status.json, history.json and incidents.json (branch status-data).
// A component is "down" after 2 failed checks in a row (about 10 minutes), so a single slow
// answer does not page anyone. Going down opens a GitHub issue labelled "incidente" and sends
// an ntfy alert; coming back comments, closes the issue and sends a second alert.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

export const DOWN_AFTER = 2;
export const HISTORY_DAYS = 90;
const TIMEOUT_MS = 10_000;

/** What is checked. `ok` decides from the HTTP status and body whether the part works. */
export function checks(supabaseUrl, key) {
  const headers = { apikey: key, Authorization: `Bearer ${key}` };
  return [
    {
      id: 'api',
      name: 'Servidor',
      description: 'Base de datos y API',
      url: `${supabaseUrl}/rest/v1/rpc/status_ping`,
      init: {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: '{}',
      },
      ok: (status) => status === 200,
    },
    {
      id: 'auth',
      name: 'Inicio de sesión',
      description: 'Cuentas y sesiones',
      url: `${supabaseUrl}/auth/v1/health`,
      init: { headers },
      ok: (status) => status === 200,
    },
    {
      id: 'functions',
      name: 'Funciones',
      description: 'Exportar datos, borrar cuenta, avisos de chat',
      // Without a signed-in user the gateway answers 401 and the function 405: both mean the
      // service is up. Only timeouts and 5xx count as down.
      url: `${supabaseUrl}/functions/v1/export-data`,
      init: { headers: { apikey: key } },
      ok: (status) => status > 0 && status < 500,
    },
    {
      id: 'map',
      name: 'Mapa',
      description: 'OpenFreeMap',
      url: 'https://tiles.openfreemap.org/styles/liberty',
      init: {},
      ok: (status) => status === 200,
    },
    {
      id: 'push',
      name: 'Avisos',
      description: 'Notificaciones por ntfy',
      url: 'https://ntfy.sh/v1/health',
      init: {},
      ok: (status, body) => status === 200 && /"healthy"\s*:\s*true/.test(body),
    },
  ];
}

export async function probe(check, fetchImpl = fetch) {
  const started = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetchImpl(check.url, { ...check.init, signal: controller.signal });
    const body = await res.text();
    return {
      id: check.id,
      ok: check.ok(res.status, body),
      status: res.status,
      ms: Date.now() - started,
    };
  } catch {
    return { id: check.id, ok: false, status: 0, ms: Date.now() - started };
  } finally {
    clearTimeout(timer);
  }
}

const day = (iso) => iso.slice(0, 10);

/**
 * Folds one round of results into the previous state. Pure: returns the new status, the new
 * history and the events (down / up) to announce.
 */
export function advance(prev, history, defs, results, now) {
  const components = {};
  const events = [];
  for (const def of defs) {
    const r = results.find((x) => x.id === def.id);
    const before = prev?.components?.[def.id] ?? { state: 'up', fails: 0, since: now };
    const fails = r?.ok ? 0 : before.fails + 1;
    let state = before.state;
    let since = before.since;
    let issue = before.issue ?? null;
    if (r?.ok && before.state === 'down') {
      state = 'up';
      events.push({ type: 'up', id: def.id, name: def.name, since: before.since, issue });
      since = now;
      issue = null;
    } else if (!r?.ok && before.state === 'up' && fails >= DOWN_AFTER) {
      state = 'down';
      since = now;
      events.push({ type: 'down', id: def.id, name: def.name, status: r?.status ?? 0 });
    }
    components[def.id] = {
      name: def.name,
      description: def.description,
      state,
      fails,
      since,
      issue,
      last: { ok: Boolean(r?.ok), status: r?.status ?? 0, ms: r?.ms ?? null, at: now },
    };
  }

  const next = structuredClone(history ?? {});
  const today = day(now);
  for (const r of results) {
    const days = (next[r.id] ??= {});
    const d = (days[today] ??= { up: 0, total: 0, ms: 0 });
    d.total += 1;
    if (r.ok) {
      d.up += 1;
      d.ms += r.ms;
    }
  }
  const cutoff = day(new Date(Date.parse(now) - HISTORY_DAYS * 86_400_000).toISOString());
  for (const days of Object.values(next)) {
    for (const k of Object.keys(days)) if (k < cutoff) delete days[k];
  }

  const down = Object.values(components).filter((c) => c.state === 'down').length;
  const overall = down === 0 ? 'operational' : down >= 3 ? 'outage' : 'degraded';
  return { status: { updated_at: now, overall, components }, history: next, events };
}

/**
 * The incident list the status page shows (no GitHub needed to read it): one entry per
 * outage, open until the part answers again. Entries older than the history window go away.
 */
export function recordIncidents(list, events, now) {
  const next = (list ?? []).map((i) => ({ ...i }));
  for (const e of events) {
    if (e.type === 'down') {
      next.push({ id: e.id, name: e.name, since: now, until: null });
    } else if (e.type === 'up') {
      const open = [...next].reverse().find((i) => i.id === e.id && i.until === null);
      if (open) open.until = now;
    }
  }
  const cutoff = Date.parse(now) - HISTORY_DAYS * 86_400_000;
  return next.filter((i) => (i.until ?? now) && Date.parse(i.until ?? now) >= cutoff).slice(-60);
}

/** Uptime percentage of one component over the stored days (null without data). */
export function uptime(days) {
  let up = 0;
  let total = 0;
  for (const d of Object.values(days ?? {})) {
    up += d.up;
    total += d.total;
  }
  return total === 0 ? null : Math.round((1000 * up) / total) / 10;
}

export function minutesBetween(from, to) {
  return Math.max(1, Math.round((Date.parse(to) - Date.parse(from)) / 60_000));
}

async function readJson(path, fallback) {
  try {
    return JSON.parse(await readFile(path, 'utf8'));
  } catch {
    return fallback;
  }
}

async function announce(events, status) {
  const topic = process.env.NTFY_OPS_TOPIC;
  const token = process.env.GITHUB_TOKEN;
  const repo = process.env.GITHUB_REPOSITORY;
  const gh = (path, body, method = 'POST') =>
    fetch(`https://api.github.com/repos/${repo}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    }).then((r) => (r.ok ? r.json() : Promise.reject(new Error(`GitHub ${r.status}`))));

  for (const e of events) {
    const c = status.components[e.id];
    try {
      if (e.type === 'down' && token && repo) {
        const issue = await gh('/issues', {
          title: `Caída: ${e.name}`,
          labels: ['incidente'],
          body:
            `**${e.name}** no responde desde ${c.since} (UTC).\n\n` +
            `Último resultado: ${e.status === 0 ? 'sin respuesta' : `HTTP ${e.status}`}.\n\n` +
            'Este aviso se abrió solo y se cerrará solo cuando vuelva a responder. ' +
            'Las novedades se publican aquí y en la página de estado.',
        });
        c.issue = issue.number;
      }
      if (e.type === 'up' && token && repo && e.issue) {
        const mins = minutesBetween(e.since, status.updated_at);
        await gh(`/issues/${e.issue}/comments`, {
          body: `Resuelto: **${e.name}** vuelve a responder. Duración: ${mins} min.`,
        });
        await gh(`/issues/${e.issue}`, { state: 'closed', state_reason: 'completed' }, 'PATCH');
      }
    } catch (err) {
      console.error(`issue for ${e.id}:`, err.message);
    }
    if (topic) {
      const title = e.type === 'down' ? `Caída: ${e.name}` : `Resuelto: ${e.name}`;
      const message =
        e.type === 'down'
          ? `No responde desde hace ~${DOWN_AFTER * 5} min.`
          : `Vuelve a responder tras ${minutesBetween(e.since, status.updated_at)} min.`;
      await fetch(`https://ntfy.sh/${topic}`, {
        method: 'POST',
        headers: {
          Title: title,
          Priority: e.type === 'down' ? '5' : '3',
          Tags: e.type === 'down' ? 'rotating_light' : 'white_check_mark',
        },
        body: message,
      }).catch((err) => console.error('ntfy:', err.message));
    }
  }
}

async function main() {
  const dir = process.argv[2] ?? 'status-data';
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error('SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY are required');
  const defs = checks(url.replace(/\/$/, ''), key);

  // Twice, a few seconds apart, only for what failed: a blip is not an outage.
  let results = await Promise.all(defs.map((d) => probe(d)));
  const failed = defs.filter((d) => !results.find((r) => r.id === d.id).ok);
  if (failed.length > 0) {
    await new Promise((r) => setTimeout(r, 5_000));
    const again = await Promise.all(failed.map((d) => probe(d)));
    results = results.map((r) => again.find((a) => a.id === r.id) ?? r);
  }

  await mkdir(dir, { recursive: true });
  const prev = await readJson(join(dir, 'status.json'), null);
  const history = await readJson(join(dir, 'history.json'), {});
  const incidents = await readJson(join(dir, 'incidents.json'), []);
  const now = new Date().toISOString();
  const { status, history: nextHistory, events } = advance(prev, history, defs, results, now);
  await announce(events, status);
  for (const [id, c] of Object.entries(status.components)) {
    c.uptime_90d = uptime(nextHistory[id]);
  }
  await writeFile(join(dir, 'status.json'), JSON.stringify(status, null, 2) + '\n');
  await writeFile(join(dir, 'history.json'), JSON.stringify(nextHistory) + '\n');
  await writeFile(
    join(dir, 'incidents.json'),
    JSON.stringify(recordIncidents(incidents, events, now)) + '\n',
  );
  for (const r of results) console.log(`${r.ok ? 'ok  ' : 'FAIL'} ${r.id} ${r.status} ${r.ms} ms`);
  for (const e of events) console.log(`event: ${e.type} ${e.id}`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
