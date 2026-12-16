// Places with arrival and departure notices (D35). The phone watches each area by itself
// (geofencing, no server and no extra battery for the GPS) and a background task posts
// "Llegué a Casa" in the circle chat when it crosses the edge.
import * as Location from 'expo-location';

import { supabase } from '@/lib/supabase';

import { PLACES_TASK } from './config';
import { placesKey, type Place } from './rules';

export const placeKeys = { mine: ['places'] as const };

const CACHE_KEY = 'presence.places.v1';
const WATCH_KEY = 'presence.places_watch.v1';

export async function fetchPlaces(): Promise<Place[]> {
  const { data, error } = await supabase
    .from('places')
    .select('id, circle_id, name, lat, lng, radius_m')
    .order('created_at');
  if (error) throw error;
  return data;
}

export async function addPlace(ownerId: string, p: Omit<Place, 'id'>): Promise<void> {
  const { error } = await supabase
    .from('places')
    .insert({ owner_id: ownerId, ...p, name: p.name.trim() });
  if (error) throw error;
}

export async function deletePlace(id: string): Promise<void> {
  const { error } = await supabase.from('places').delete().eq('id', id);
  if (error) throw error;
}

/** The places the background task knows about (it runs without network to the database). */
export function cachedPlaces(): Place[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(CACHE_KEY) ?? '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Watches the given places (or stops when there are none). Needs the background location
 * permission; without it the places stay saved and are watched once it is granted.
 */
export async function watchPlaces(places: readonly Place[]): Promise<void> {
  localStorage.setItem(CACHE_KEY, JSON.stringify(places));
  const running = await Location.hasStartedGeofencingAsync(PLACES_TASK).catch(() => false);
  if (places.length === 0) {
    if (running) await Location.stopGeofencingAsync(PLACES_TASK);
    localStorage.removeItem(WATCH_KEY);
    return;
  }
  const bg = await Location.getBackgroundPermissionsAsync();
  if (!bg.granted) return;
  const key = placesKey(places);
  if (running && localStorage.getItem(WATCH_KEY) === key) return;
  await Location.startGeofencingAsync(
    PLACES_TASK,
    places.map((p) => ({
      identifier: p.id,
      latitude: p.lat,
      longitude: p.lng,
      radius: p.radius_m,
      notifyOnEnter: true,
      notifyOnExit: true,
    })),
  );
  localStorage.setItem(WATCH_KEY, key);
}

/** On app start and sign-in: fetch my places and keep the watch in step. */
export async function syncPlaces(): Promise<void> {
  await watchPlaces(await fetchPlaces());
}

/** Sign-out: nothing keeps watching for a signed-out person. */
export async function stopPlaces(): Promise<void> {
  localStorage.removeItem(CACHE_KEY);
  localStorage.removeItem(WATCH_KEY);
  if (await Location.hasStartedGeofencingAsync(PLACES_TASK).catch(() => false)) {
    await Location.stopGeofencingAsync(PLACES_TASK);
  }
}
