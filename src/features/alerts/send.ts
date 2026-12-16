// Helpers for the alerts (D35): SOS, "Ya llegué", low battery and places. The messages
// themselves go out through the outbox (outbox.ts). No React here: background tasks use it too.
import * as Location from 'expo-location';

import { supabase } from '@/lib/supabase';

import type { Point } from './outbox-rules';

/**
 * A fresh fix, or the last known one (no older than maxAgeMs) when the GPS takes too long:
 * an SOS cannot wait, and an old point from elsewhere would be worse than none.
 */
export async function currentPoint(
  timeoutMs = 8_000,
  maxAgeMs = 10 * 60_000,
): Promise<Point | null> {
  const fg = await Location.getForegroundPermissionsAsync();
  if (!fg.granted) return null;
  const fresh = Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }).catch(
    () => null,
  );
  const late = new Promise<null>((resolve) => setTimeout(() => resolve(null), timeoutMs));
  const pos =
    (await Promise.race([fresh, late])) ??
    (await Location.getLastKnownPositionAsync({ maxAge: maxAgeMs }).catch(() => null));
  if (!pos) return null;
  const a = pos.coords.accuracy;
  return {
    lat: pos.coords.latitude,
    lng: pos.coords.longitude,
    accuracy_m: a != null && a >= 0 ? a : null,
  };
}

/** The chat of each circle I am in (RLS returns only mine). */
export async function circleChats(): Promise<{ id: string; circle_id: string }[]> {
  const { data, error } = await supabase
    .from('conversations')
    .select('id, circle_id')
    .eq('kind', 'circle');
  if (error) throw error;
  return (data ?? []).filter((c): c is { id: string; circle_id: string } => !!c.circle_id);
}

/** Circles where I am paused right now: automatic notices skip them (SOS does not). */
export async function pausedCircles(userId: string, now = new Date()): Promise<Set<string>> {
  const { data, error } = await supabase
    .from('circle_members')
    .select('circle_id, sharing_paused_until')
    .eq('user_id', userId);
  if (error) throw error;
  return new Set(
    (data ?? [])
      .filter((m) => {
        const u = m.sharing_paused_until;
        return u === 'infinity' || (u != null && new Date(u).getTime() > now.getTime());
      })
      .map((m) => m.circle_id),
  );
}
