// Sends queued locations to Supabase. Used by the background task (no React here).
import { supabase } from '@/lib/supabase';

import { readBattery } from './battery';
import { pickLatest, thinHistory, toHistoryRow, toLiveRow, type RawLocation } from './batch';
import { isPaused } from './pause';
import { enqueue, flush, pending, type KeyValue } from './queue';
import { cancelStaleAlarm, rescheduleStaleAlarm } from './stale-alarm';

const PAUSE_KEY = 'presence.pause_until.v1';
const HISTORY_KEY = 'presence.history_last.v1';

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
  const latest = pickLatest(locations);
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

/** Handles one batch from the OS: queue it, then try to send everything queued. */
export async function handleBatch(
  locations: RawLocation[],
): Promise<'sent' | 'queued' | 'skipped'> {
  // Privacy: while paused nothing is stored or sent, not even locally.
  if (isPaused(cachedPause())) return 'skipped';
  const { data } = await supabase.auth.getSession();
  const userId = data.session?.user.id;
  if (!userId) return 'skipped';
  enqueue(storage(), locations);
  const result = await flush(storage(), (batch) => send(userId, batch));
  if (result === 'sent') await rescheduleStaleAlarm().catch(() => undefined);
  return result === 'failed' ? 'queued' : 'sent';
}

/** Retry the queue (e.g. when the app returns to the foreground with network). */
export async function retryQueue(): Promise<void> {
  const { data } = await supabase.auth.getSession();
  const userId = data.session?.user.id;
  if (!userId || isPaused(cachedPause())) return;
  const result = await flush(storage(), (batch) => send(userId, batch));
  if (result === 'sent') await rescheduleStaleAlarm().catch(() => undefined);
}

/** Sign-out: the history thinning mark belongs to the account that set it. */
export function forgetUploadState(): void {
  storage().removeItem(HISTORY_KEY);
}

/** Number of locations waiting for network (shown on the map). */
export function pendingCount(): number {
  return pending(storage()).length;
}
