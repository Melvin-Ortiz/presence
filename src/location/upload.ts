// Sends queued locations to Supabase. Used by the background task (no React here).
import * as Battery from 'expo-battery';

import { supabase } from '@/lib/supabase';

import {
  pickLatest,
  toHistoryRow,
  toLiveRow,
  type Battery as BatteryInfo,
  type RawLocation,
} from './batch';
import { isPaused } from './pause';
import { enqueue, flush, type KeyValue } from './queue';

const PAUSE_KEY = 'presence.pause_until.v1';

function storage(): KeyValue {
  return localStorage;
}

/** Cached copy of profiles.sharing_paused_until, readable without network in the task. */
export function cachePause(until: string | null): void {
  if (until) storage().setItem(PAUSE_KEY, until);
  else storage().removeItem(PAUSE_KEY);
}

export function cachedPause(): string | null {
  return storage().getItem(PAUSE_KEY);
}

async function readBattery(): Promise<BatteryInfo> {
  try {
    const p = await Battery.getPowerStateAsync();
    const charging =
      p.batteryState === Battery.BatteryState.CHARGING ||
      p.batteryState === Battery.BatteryState.FULL;
    return { level: p.batteryLevel, charging };
  } catch {
    return { level: null, charging: null };
  }
}

async function send(userId: string, locations: RawLocation[]): Promise<void> {
  const latest = pickLatest(locations);
  if (!latest) return;
  // History first: duplicates are ignored (unique user_id + recorded_at), so a retry is harmless.
  const history = await supabase.from('location_history').upsert(
    locations.map((l) => toHistoryRow(userId, l)),
    { onConflict: 'user_id,recorded_at', ignoreDuplicates: true },
  );
  if (history.error) throw history.error;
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
  return result === 'failed' ? 'queued' : 'sent';
}

/** Retry the queue (e.g. when the app returns to the foreground with network). */
export async function retryQueue(): Promise<void> {
  const { data } = await supabase.auth.getSession();
  const userId = data.session?.user.id;
  if (!userId || isPaused(cachedPause())) return;
  await flush(storage(), (batch) => send(userId, batch));
}
