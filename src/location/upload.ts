// Sends queued locations to Supabase. Used by the background task (no React here).
import { supabase } from '@/lib/supabase';

import { readBattery } from './battery';
import { pickBest, thinHistory, toHistoryRow, toLiveRow, type RawLocation } from './batch';
import { emitLocalFix } from './local-fix';
import { isMoving, readMotion, saveMotion, shouldUploadNow, STILL, updateMotion } from './motion';
import { isPaused } from './pause';
import { enqueue, flush, pending, type KeyValue } from './queue';
import { cancelStaleAlarm, rescheduleStaleAlarm } from './stale-alarm';

const PAUSE_KEY = 'presence.pause_until.v1';
const HISTORY_KEY = 'presence.history_last.v1';
const UPLOAD_AT_KEY = 'presence.upload_at.v1';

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

async function send(userId: string, locations: RawLocation[]): Promise<void> {
  const latest = pickBest(locations);
  if (!latest) return;
  // History first: duplicates are ignored (unique user_id + recorded_at), so a retry is harmless.
  const lastKept = Number(storage().getItem(HISTORY_KEY)) || null;
  const points = thinHistory(locations, lastKept);
  if (points.length > 0) {
    const history = await supabase.from('location_history').upsert(
      points.map((l) => toHistoryRow(userId, l)),
      { onConflict: 'user_id,recorded_at', ignoreDuplicates: true },
    );
    if (history.error) throw history.error;
    storage().setItem(HISTORY_KEY, String(points[points.length - 1].timestamp));
  }
  // The server trigger keeps the row if this one is older (docs/02, "Flujo de ubicación").
  const live = await supabase
    .from('live_locations')
    .upsert(toLiveRow(userId, latest, await readBattery()), { onConflict: 'user_id' });
  if (live.error) throw live.error;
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
 * Handles one batch from the OS: queue it, then send everything queued. Moving, it goes out at
 * once; still, at most every 30 s (motion.ts). `immediate` sends regardless (app just opened).
 */
export async function handleBatch(
  locations: RawLocation[],
  { immediate = false }: { immediate?: boolean } = {},
): Promise<'sent' | 'queued' | 'held' | 'skipped'> {
  // Privacy: while paused nothing is stored or sent, not even locally.
  if (isPaused(cachedPause())) {
    saveMotion(storage(), STILL);
    return 'skipped';
  }
  const { data } = await supabase.auth.getSession();
  const userId = data.session?.user.id;
  if (!userId) return 'skipped';
  const latest = pickBest(locations);
  if (latest) emitLocalFix(latest);
  const now = Date.now();
  const motion = updateMotion(readMotion(storage()), locations);
  saveMotion(storage(), motion);
  enqueue(storage(), locations);
  const lastUpload = Number(storage().getItem(UPLOAD_AT_KEY)) || 0;
  if (!immediate && !shouldUploadNow(isMoving(motion, now), lastUpload, now)) return 'held';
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
  saveMotion(storage(), STILL);
}

/** Number of locations waiting for network (shown on the map). */
export function pendingCount(): number {
  return pending(storage()).length;
}
