// Pure map helpers (tested): who is shown where, camera bounds, directions links, status texts.

export type LiveLocation = {
  user_id: string;
  lat: number;
  lng: number;
  accuracy_m: number | null;
  speed_mps: number | null;
  battery_level: number | null;
  is_charging: boolean | null;
  recorded_at: string;
};

export type MapMember = {
  user_id: string;
  display_name: string;
  avatar_url: string | null;
  avatar_emoji: string | null;
  status_text: string | null;
  color: string;
  sharing_paused_until: string | null;
  permission_status: Record<string, unknown> | null;
  location: LiveLocation | null;
};

/** [west, south, east, north] around every located member, with a minimum span. */
export function boundsFor(
  members: readonly MapMember[],
  minSpanDeg = 0.01,
): [number, number, number, number] | null {
  const located = members.flatMap((m) => (m.location ? [m.location] : []));
  if (located.length === 0) return null;
  let w = Infinity;
  let s = Infinity;
  let e = -Infinity;
  let n = -Infinity;
  for (const l of located) {
    w = Math.min(w, l.lng);
    e = Math.max(e, l.lng);
    s = Math.min(s, l.lat);
    n = Math.max(n, l.lat);
  }
  const padLng = Math.max(0, (minSpanDeg - (e - w)) / 2);
  const padLat = Math.max(0, (minSpanDeg - (n - s)) / 2);
  return [w - padLng, s - padLat, e + padLng, n + padLat];
}

/** Free directions without any API key: Apple Maps on iOS, the default maps app on Android. */
export function directionsUrl(platform: 'ios' | 'android', lat: number, lng: number): string {
  const ll = `${lat.toFixed(6)},${lng.toFixed(6)}`;
  return platform === 'ios' ? `maps://?daddr=${ll}` : `google.navigation:q=${ll}`;
}

/** Fallback when no navigation app handles the first link. */
export function directionsFallbackUrl(lat: number, lng: number, label: string): string {
  const ll = `${lat.toFixed(6)},${lng.toFixed(6)}`;
  return `geo:${ll}?q=${ll}(${encodeURIComponent(label)})`;
}

/** "Ubicación limitada": the person's phone is not allowed to share in the background or precisely. */
export function limitedReason(status: Record<string, unknown> | null | undefined): string | null {
  if (!status || Object.keys(status).length === 0) return null;
  if (status.location_foreground !== 'granted') return 'Ubicación desactivada en su teléfono';
  if (status.location_background !== 'granted')
    return 'Ubicación limitada: solo con la app abierta';
  if (status.location_precise !== 'granted') return 'Ubicación aproximada';
  return null;
}

export function batteryText(level: number | null, charging: boolean | null): string | null {
  if (level == null) return null;
  const pct = `${Math.round(level * 100)} %`;
  return charging ? `Batería ${pct} (cargando)` : `Batería ${pct}`;
}

export function speedText(speedMps: number | null): string | null {
  if (speedMps == null || speedMps < 1) return null; // under ~4 km/h: walking pace or still
  return `${Math.round(speedMps * 3.6)} km/h`;
}

export function accuracyText(accuracy: number | null): string | null {
  if (accuracy == null) return null;
  return accuracy >= 1000 ? `±${(accuracy / 1000).toFixed(1)} km` : `±${Math.round(accuracy)} m`;
}

/**
 * Over this, a position is shown as approximate (a ring on the map, "Ubicación aproximada" in
 * the lists): GPS gives a few meters outdoors; tens of meters or more means Wi-Fi or cell
 * towers, and the person may be anywhere inside the ring. The app says so, as Google Maps does.
 */
export const APPROX_FROM_M = 50;

export function isApproximate(accuracy: number | null | undefined): boolean {
  return accuracy != null && Number.isFinite(accuracy) && accuracy > APPROX_FROM_M;
}

/**
 * Over this, the map draws the accuracy ring under the pin, even when the position is not
 * "approximate": indoors the phone falls back to Wi-Fi and is often 20 to 40 m off, and the
 * ring shows where the person may really be instead of pinning them to the wrong building.
 */
export const RING_FROM_M = 20;

export function showsAccuracyRing(accuracy: number | null | undefined): boolean {
  return accuracy != null && Number.isFinite(accuracy) && accuracy > RING_FROM_M;
}

/** "Ubicación aproximada (±400 m)", or null when the position is precise. */
export function approximateText(accuracy: number | null | undefined): string | null {
  if (!isApproximate(accuracy)) return null;
  return `Ubicación aproximada (${accuracyText(accuracy as number)})`;
}

/** A circle of `radius` meters around a point, as a GeoJSON ring for a fill layer. */
export function accuracyRing(
  lat: number,
  lng: number,
  radius: number,
  steps = 48,
): [number, number][] {
  const mPerDegLat = 111_320;
  const mPerDegLng = mPerDegLat * Math.max(0.01, Math.cos((lat * Math.PI) / 180));
  const ring: [number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * 2 * Math.PI;
    ring.push([
      lng + (Math.sin(a) * radius) / mPerDegLng,
      lat + (Math.cos(a) * radius) / mPerDegLat,
    ]);
  }
  return ring;
}

export function clockTime(iso: string): string {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/** Applies a Realtime change to the cached locations, never moving a marker back in time. */
export function mergeLocation(
  current: readonly LiveLocation[],
  incoming: LiveLocation,
): LiveLocation[] {
  const existing = current.find((l) => l.user_id === incoming.user_id);
  if (existing && new Date(existing.recorded_at) >= new Date(incoming.recorded_at)) {
    return current as LiveLocation[];
  }
  return [...current.filter((l) => l.user_id !== incoming.user_id), incoming];
}

/**
 * A refetch of the circle's rows, merged with what the map already shows: a row the map has
 * newer (my own fix from this phone, a Realtime event that beat the request) is kept, so a
 * marker never jumps back to an older place. People missing from the refetch (paused, left)
 * are dropped.
 */
export function keepNewer(
  fresh: readonly LiveLocation[],
  shown: readonly LiveLocation[] | undefined,
): LiveLocation[] {
  if (!shown) return [...fresh];
  return fresh.map((row) => {
    const mine = shown.find((l) => l.user_id === row.user_id);
    return mine && new Date(mine.recorded_at) > new Date(row.recorded_at) ? mine : row;
  });
}

type LocalFix = {
  timestamp: number;
  coords: { latitude: number; longitude: number; accuracy: number | null; speed: number | null };
};

/** This phone's battery, read on the phone itself (null when it could not be read). */
export type LocalBattery = { level: number | null; charging: boolean | null };

/**
 * A fix of this phone as a map row. The battery is the one this phone reads right now; only
 * when it could not be read does it fall back to the last row the server sent. (The server
 * copy of my own row is older than the local fix, so it never replaces it: before, my own
 * battery stayed at the value the map loaded with, even after charging to 100 %.)
 */
export function localLocation(
  userId: string,
  fix: LocalFix,
  previous: LiveLocation | null,
  battery: LocalBattery | null = null,
): LiveLocation {
  const positive = (n: number | null) => (n == null || !Number.isFinite(n) || n < 0 ? null : n);
  return {
    user_id: userId,
    lat: fix.coords.latitude,
    lng: fix.coords.longitude,
    accuracy_m: positive(fix.coords.accuracy),
    speed_mps: positive(fix.coords.speed),
    battery_level: batteryLevelOf(battery) ?? previous?.battery_level ?? null,
    is_charging: battery?.charging ?? previous?.is_charging ?? null,
    recorded_at: new Date(fix.timestamp).toISOString(),
  };
}

function batteryLevelOf(b: LocalBattery | null): number | null {
  const level = b?.level;
  return level == null || !Number.isFinite(level) || level < 0 || level > 1 ? null : level;
}

/**
 * My own row with the battery this phone just read, keeping position and time. Used when the
 * battery changes while I stand still (plugging in, unplugging), so the chip follows at once.
 */
export function withLocalBattery(
  rows: readonly LiveLocation[],
  userId: string,
  battery: LocalBattery,
): LiveLocation[] {
  const level = batteryLevelOf(battery);
  if (level == null && battery.charging == null) return rows as LiveLocation[];
  return rows.map((row) =>
    row.user_id === userId
      ? {
          ...row,
          battery_level: level ?? row.battery_level,
          is_charging: battery.charging ?? row.is_charging,
        }
      : row,
  );
}

type Address = {
  name?: string | null;
  street?: string | null;
  streetNumber?: string | null;
  district?: string | null;
  city?: string | null;
  subregion?: string | null;
};

/** Short approximate address from the phone's own geocoder (free, no API key). */
export function formatAddress(a: Address | null | undefined): string | null {
  if (!a) return null;
  const street = a.street ? [a.street, a.streetNumber].filter(Boolean).join(' ') : null;
  const place = street ?? a.name ?? a.district ?? null;
  const city = a.city ?? a.subregion ?? null;
  const parts = [place, city].filter((p, i, arr) => p && arr.indexOf(p) === i);
  return parts.length ? `Cerca de ${parts.join(', ')}` : null;
}
