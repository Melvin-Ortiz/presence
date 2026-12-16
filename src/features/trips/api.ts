// "Voy en camino" and meeting points (D36). No React here: the location upload calls tripTick
// from the background too.
import { sendAlert } from '@/features/alerts/outbox';
import { parseRoute, routeProfile, routeUrl } from '@/features/map/route';
import { supabase } from '@/lib/supabase';

import {
  ETA_EVERY_MS,
  isArrived,
  MEETING_POINT_MS,
  roughEtaSeconds,
  TRIP_MAX_MS,
  tripArrivedText,
  tripStartText,
  type Destination,
} from './rules';

export type Trip = {
  user_id: string;
  circle_id: string;
  dest_name: string;
  dest_lat: number;
  dest_lng: number;
  eta: string | null;
  started_at: string;
};

export type MeetingPoint = {
  circle_id: string;
  name: string;
  lat: number;
  lng: number;
  set_by: string;
  expires_at: string;
};

export const extrasKey = (circleId: string) => ['map-extras', circleId] as const;

/** Trips shown in this circle and its meeting point, for the map. */
export async function fetchCircleExtras(
  circleId: string,
): Promise<{ trips: Trip[]; meeting: MeetingPoint | null }> {
  const [trips, meeting] = await Promise.all([
    supabase
      .from('trips')
      .select('user_id, circle_id, dest_name, dest_lat, dest_lng, eta, started_at')
      .eq('circle_id', circleId),
    supabase
      .from('meeting_points')
      .select('circle_id, name, lat, lng, set_by, expires_at')
      .eq('circle_id', circleId)
      .maybeSingle(),
  ]);
  if (trips.error) throw trips.error;
  if (meeting.error) throw meeting.error;
  return { trips: trips.data ?? [], meeting: meeting.data ?? null };
}

// ---------------------------------------------------------------------------
// My trip
// ---------------------------------------------------------------------------

const TRIP_KEY = 'presence.trip.v1';

type ActiveTrip = { circleId: string; dest: Destination; startedAt: number; etaAt: number };

export function activeTrip(): ActiveTrip | null {
  try {
    const t = JSON.parse(localStorage.getItem(TRIP_KEY) ?? 'null') as ActiveTrip | null;
    if (!t || Date.now() - t.startedAt > TRIP_MAX_MS) return null;
    return t;
  } catch {
    return null;
  }
}

type Here = { lat: number; lng: number; accuracy_m?: number | null; speed?: number | null };

/** Seconds to arrive: by the free routing server when it answers, else a rough estimate. */
async function etaSeconds(from: Here, dest: Destination): Promise<number> {
  const profile = routeProfile(from, dest);
  try {
    const res = await fetch(routeUrl(from, dest, profile), { signal: AbortSignal.timeout(6_000) });
    const route = res.ok ? parseRoute(await res.json(), profile) : null;
    if (route) return route.duration;
  } catch {
    // Offline or the server is busy: the rough estimate is enough.
  }
  return roughEtaSeconds(from, dest, from.speed ?? null);
}

export async function startTrip(
  userId: string,
  circleId: string,
  dest: Destination,
  here: Here,
): Promise<{ queued: boolean }> {
  const eta = new Date(Date.now() + (await etaSeconds(here, dest)) * 1000).toISOString();
  const { error } = await supabase.from('trips').upsert(
    {
      user_id: userId,
      circle_id: circleId,
      dest_name: dest.name,
      dest_lat: dest.lat,
      dest_lng: dest.lng,
      eta,
      started_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' },
  );
  if (error) throw error;
  localStorage.setItem(
    TRIP_KEY,
    JSON.stringify({ circleId, dest, startedAt: Date.now(), etaAt: Date.now() }),
  );
  const r = await sendAlert({
    event: 'trip',
    target: { kind: 'circle', circleId, onlyIfLive: false },
    text: tripStartText(dest.name, eta),
  });
  return { queued: r.queued };
}

export async function endTrip(userId: string): Promise<void> {
  localStorage.removeItem(TRIP_KEY);
  const { error } = await supabase.from('trips').delete().eq('user_id', userId);
  if (error) throw error;
}

let ticking = false;

/**
 * Called with each upload (also in the background): arriving ends the trip and tells the
 * circle; otherwise the estimate is refreshed once a minute.
 */
export async function tripTick(userId: string, here: Here): Promise<void> {
  const trip = activeTrip();
  if (!trip) {
    if (localStorage.getItem(TRIP_KEY)) {
      localStorage.removeItem(TRIP_KEY);
      await supabase.from('trips').delete().eq('user_id', userId);
    }
    return;
  }
  if (ticking) return;
  ticking = true;
  try {
    if (isArrived(here, trip.dest)) {
      localStorage.removeItem(TRIP_KEY);
      await sendAlert({
        event: 'arrived',
        target: { kind: 'circle', circleId: trip.circleId, onlyIfLive: false },
        text: tripArrivedText(trip.dest.name),
      });
      await supabase.from('trips').delete().eq('user_id', userId);
      return;
    }
    if (Date.now() - trip.etaAt < ETA_EVERY_MS) return;
    localStorage.setItem(TRIP_KEY, JSON.stringify({ ...trip, etaAt: Date.now() }));
    const eta = new Date(Date.now() + (await etaSeconds(here, trip.dest)) * 1000).toISOString();
    await supabase
      .from('trips')
      .update({ eta, updated_at: new Date().toISOString() })
      .eq('user_id', userId);
  } finally {
    ticking = false;
  }
}

/** Sign-out: no trip stays behind. */
export function forgetTrip(): void {
  localStorage.removeItem(TRIP_KEY);
}

// ---------------------------------------------------------------------------
// Meeting point
// ---------------------------------------------------------------------------

export async function setMeetingPoint(
  userId: string,
  circleId: string,
  point: { name: string; lat: number; lng: number },
): Promise<void> {
  const { error } = await supabase.from('meeting_points').upsert(
    {
      circle_id: circleId,
      name: point.name,
      lat: point.lat,
      lng: point.lng,
      set_by: userId,
      expires_at: new Date(Date.now() + MEETING_POINT_MS).toISOString(),
    },
    { onConflict: 'circle_id' },
  );
  if (error) throw error;
  await sendAlert({
    event: 'meeting_point',
    target: { kind: 'circle', circleId, onlyIfLive: false },
    point: { lat: point.lat, lng: point.lng, accuracy_m: null },
  });
}

export async function clearMeetingPoint(circleId: string): Promise<void> {
  const { error } = await supabase.from('meeting_points').delete().eq('circle_id', circleId);
  if (error) throw error;
}
