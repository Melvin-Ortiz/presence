// Sends queued locations to Supabase. Used by the background task (no React here).
import { AppState } from 'react-native';

import { supabase } from '@/lib/supabase';

import { maybeAlertBattery } from '@/features/alerts/battery';
import { flushAlerts, pendingAlerts } from '@/features/alerts/outbox';
import { ensurePlacesWatched } from '@/features/places/api';
import { safetyTick } from '@/features/safety/api';

import { readBattery } from './battery';
import { batteryChanged, readSentBattery } from './battery-change';
import { pickBest, thinHistory, toHistoryRow, toLiveRow, type RawLocation } from './batch';
import { emitLocalFix } from './local-fix';
import {
  dropGlitches,
  isMoving,
  readMotion,
  saveMotion,
  shouldUploadNow,
  STILL,
  updateMotion,
} from './motion';
import { isPaused } from './pause';
import { readSmooth, saveSmooth, smoothFixes } from './smooth';
import { enqueue, flush, pending, type KeyValue } from './queue';
import { cancelStaleAlarm, rescheduleStaleAlarm } from './stale-alarm';

const PAUSE_KEY = 'presence.pause_until.v1';
const HISTORY_KEY = 'presence.history_last.v1';
const UPLOAD_AT_KEY = 'presence.upload_at.v1';
const WATCHED_KEY = 'presence.watched_until.v1';
const FAILED_KEY = 'presence.upload_failed.v1';
const HISTORY_POS_KEY = 'presence.history_pos.v1';
const BATTERY_SENT_KEY = 'presence.battery_sent.v1';

/** Until when somebody looks at my location (a map open on my circle, a live link). */
export function watchedUntil(): number {
  return Number(storage().getItem(WATCHED_KEY)) || 0;
}

function storage(): KeyValue {
  return localStorage;
}

/** Cached copy of profiles.sharing_paused_until, readable without network in the task. */
export function cachePause(until: string | null): void {
  if (until) storage().setItem(PAUSE_KEY, until);
  else storage().removeItem(PAUSE_KEY);
  if (isPaused(until)) void cancelStaleAlarm();
}

export function cachedPause(): string | null {
  return storage().getItem(PAUSE_KEY);
}

/**
 * A live upload that hangs (weak signal, tunnel) would hold back every fix behind it, so it
 * gives up sooner than the app-wide 20 s and the next fix tries again.
 */
export const LIVE_TIMEOUT_MS = 8_000;

function deadline(ms: number): { signal: AbortSignal; done: () => void } {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  return { signal: controller.signal, done: () => clearTimeout(timer) };
}

// The battery changes slowly: read it at most every 30 s instead of on every fix.
let batteryCache: { at: number; value: Awaited<ReturnType<typeof readBattery>> } | null = null;
async function battery() {
  const now = Date.now();
  if (!batteryCache || now - batteryCache.at > 30_000 || now < batteryCache.at)
    batteryCache = { at: now, value: await readBattery() };
  return batteryCache.value;
}

function readHistoryPos(): readonly [number, number] | null {
  try {
    const v = JSON.parse(storage().getItem(HISTORY_POS_KEY) ?? 'null') as unknown;
    return Array.isArray(v) && v.length === 2 && v.every(Number.isFinite)
      ? [v[0] as number, v[1] as number]
      : null;
  } catch {
    return null;
  }
}

async function send(userId: string, locations: RawLocation[]): Promise<void> {
  const latest = pickBest(locations);
  if (!latest) return;
  // Live row first: it is what people are watching. The server trigger keeps the row if this
  // one is older (docs/02, "Flujo de ubicación"), so a retry or a late duplicate is harmless.
  const live = deadline(LIVE_TIMEOUT_MS);
  const level = await battery();
  // Low battery notice for the circles (D35); never holds the upload.
  void maybeAlertBattery(level).catch(() => undefined);
  try {
    const row = toLiveRow(userId, latest, level);
    // Same upsert as before (RLS and the keep-newest guard apply); it also answers whether
    // somebody is watching, which sets the upload pace (motion.ts).
    const res = await supabase
      .rpc('push_location', {
        lat: row.lat,
        lng: row.lng,
        accuracy_m: row.accuracy_m,
        speed_mps: row.speed_mps,
        heading: row.heading,
        battery_level: row.battery_level,
        is_charging: row.is_charging,
        activity: row.activity,
        recorded_at: row.recorded_at,
      })
      .abortSignal(live.signal);
    if (res.error) throw res.error;
    storage().setItem(
      BATTERY_SENT_KEY,
      JSON.stringify({ level: row.battery_level, charging: row.is_charging }),
    );
    const until = typeof res.data === 'string' ? Date.parse(res.data) : NaN;
    storage().setItem(WATCHED_KEY, String(Number.isFinite(until) ? until : 0));
  } finally {
    live.done();
  }
  // The connection works: alerts saved without signal go out now, even with the app closed.
  if (pendingAlerts() > 0) void flushAlerts().catch(() => undefined);
  // Places are watched again after a reboot even if the app was not opened (D35).
  void ensurePlacesWatched().catch(() => undefined);
  // History: duplicates are ignored (unique user_id + recorded_at), so a retry is harmless.
  const lastKept = Number(storage().getItem(HISTORY_KEY)) || null;
  const lastPos = readHistoryPos();
  const points = thinHistory(locations, lastKept, lastPos);
  if (points.length > 0) {
    const history = await supabase.from('location_history').upsert(
      points.map((l) => toHistoryRow(userId, l)),
      { onConflict: 'user_id,recorded_at', ignoreDuplicates: true },
    );
    if (history.error) throw history.error;
    const last = points[points.length - 1];
    storage().setItem(HISTORY_KEY, String(last.timestamp));
    storage().setItem(
      HISTORY_POS_KEY,
      JSON.stringify([last.coords.latitude, last.coords.longitude]),
    );
  }
}

/** True while the phone is on the move (see motion.ts). */
export function currentlyMoving(now = Date.now()): boolean {
  return isMoving(readMotion(storage()), now);
}

let flushing = false;

async function flushNow(userId: string): Promise<'sent' | 'empty' | 'failed' | 'busy'> {
  // One upload at a time: at one fix per second a slow network would otherwise stack requests.
  // Fixes that arrive meanwhile stay queued and go out with the next one.
  if (flushing) return 'busy';
  flushing = true;
  try {
    const result = await flush(storage(), (batch) => send(userId, batch));
    // Fixes that arrived during a slow upload go out right after it, not with the next fix.
    for (let i = 0; i < 2 && result === 'sent' && pending(storage()).length > 0; i++) {
      const again = await flush(storage(), (batch) => send(userId, batch));
      if (again === 'failed') break;
    }
    if (result === 'failed') storage().setItem(FAILED_KEY, String(Date.now()));
    else storage().removeItem(FAILED_KEY);
    if (result === 'sent') {
      storage().setItem(UPLOAD_AT_KEY, String(Date.now()));
      await rescheduleStaleAlarm().catch(() => undefined);
    }
    return result;
  } finally {
    flushing = false;
  }
}

/**
 * Handles one batch from the OS: queue it, then send everything queued. With the app open or
 * on the move it goes out at once; still with the app closed, at most every 30 s (motion.ts).
 * `immediate` sends regardless (open-app watch, app just opened).
 */
export async function handleBatch(
  locations: RawLocation[],
  { immediate = false }: { immediate?: boolean } = {},
): Promise<'sent' | 'queued' | 'held' | 'skipped'> {
  // Privacy: while paused nothing is stored or sent, not even locally.
  if (isPaused(cachedPause())) {
    saveMotion(storage(), STILL);
    saveSmooth(storage(), null);
    return 'skipped';
  }
  const { data } = await supabase.auth.getSession();
  const userId = data.session?.user.id;
  if (!userId) return 'skipped';
  const before = readMotion(storage());
  const { kept, dropped } = dropGlitches(before, locations);
  // Smoothed fixes are what this map, the circle and the history see (smooth.ts). Fixes older
  // than the last one handled are left out, so the marker never steps back.
  const smoothed = smoothFixes(readSmooth(storage()), kept);
  saveSmooth(storage(), smoothed.state);
  const good = smoothed.fixes;
  if (good.length === 0) {
    saveMotion(storage(), { ...before, dropped });
    return 'held';
  }
  const latest = pickBest(good);
  if (latest) emitLocalFix(latest);
  // Crash, "still for long" and "Voy en camino" (D36): raw fixes, with or without network.
  void safetyTick(userId, kept);
  const now = Date.now();
  const motion = updateMotion({ ...before, dropped }, good);
  saveMotion(storage(), motion);
  enqueue(storage(), good);
  const lastUpload = Number(storage().getItem(UPLOAD_AT_KEY)) || 0;
  const open = AppState.currentState === 'active';
  const watched = watchedUntil() > now;
  // Plugged in, unplugged or a few points off what the circle sees: send now, even still.
  const batteryMoved = batteryChanged(
    readSentBattery(storage().getItem(BATTERY_SENT_KEY)),
    await battery(),
  );
  if (
    !immediate &&
    !batteryMoved &&
    !shouldUploadNow(isMoving(motion, now), open, watched, lastUpload, now)
  )
    return 'held';
  const result = await flushNow(userId);
  if (result === 'busy') return 'held';
  return result === 'failed' ? 'queued' : 'sent';
}

/** Retry the queue (e.g. when the app returns to the foreground with network). */
export async function retryQueue(): Promise<void> {
  const { data } = await supabase.auth.getSession();
  const userId = data.session?.user.id;
  if (!userId || isPaused(cachedPause())) return;
  await flushNow(userId);
}

/** Sign-out: the history thinning mark belongs to the account that set it. */
export function forgetUploadState(): void {
  storage().removeItem(HISTORY_KEY);
  storage().removeItem(UPLOAD_AT_KEY);
  storage().removeItem(FAILED_KEY);
  storage().removeItem(BATTERY_SENT_KEY);
  saveMotion(storage(), STILL);
  saveSmooth(storage(), null);
}

/** Number of locations waiting to go out (sent with the next upload, or after a failure). */
export function pendingCount(): number {
  return pending(storage()).length;
}

/**
 * Locations held back by a failed upload: the only ones worth a notice on the map. A fix waiting
 * a few seconds for its turn (motion.ts paces the uploads) is normal and shows nothing.
 */
export function stuckPendingCount(): number {
  if (!storage().getItem(FAILED_KEY)) return 0;
  return pending(storage()).length;
}
