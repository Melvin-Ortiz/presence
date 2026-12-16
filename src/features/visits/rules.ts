// Visits of a day (D36): where someone stopped and for how long, from the location history.
// Pure, tested without native modules.
import { distanceMeters } from '@/features/map/geo';

export type HistoryPoint = { lat: number; lng: number; recorded_at: string };
export type NamedPlace = { name: string; lat: number; lng: number; radius_m: number };

export type Visit = {
  start: number;
  end: number;
  lat: number;
  lng: number;
  /** One of the saved places, when the stop is inside it. */
  place: string | null;
};

/** Points closer than this to the stop's center belong to it. */
export const STOP_RADIUS_M = 120;
/** Shorter stops (a red light, a queue) are not visits. */
export const MIN_STOP_MS = 5 * 60_000;

/** No point for this long: the phone was off or without signal, not "still there". */
export const MAX_GAP_MS = 45 * 60_000;

type Cluster = { start: number; end: number; lat: number; lng: number; n: number };

export function computeVisits(
  points: readonly HistoryPoint[],
  places: readonly NamedPlace[] = [],
): Visit[] {
  const sorted = points
    .map((p) => ({ lat: p.lat, lng: p.lng, t: Date.parse(p.recorded_at) }))
    .filter((p) => Number.isFinite(p.t))
    .sort((a, b) => a.t - b.t);
  const visits: Visit[] = [];
  let c: Cluster | null = null;
  const close = () => {
    if (c && c.end - c.start >= MIN_STOP_MS) {
      const place = places.find((p) => distanceMeters(p, c!) <= p.radius_m + 50)?.name ?? null;
      const last = visits[visits.length - 1];
      // Same place again after a short hop (GPS jump, a walk around the block): one visit.
      if (last && distanceMeters(last, c) <= STOP_RADIUS_M && c.start - last.end < 15 * 60_000) {
        last.end = c.end;
      } else {
        visits.push({ start: c.start, end: c.end, lat: c.lat, lng: c.lng, place });
      }
    }
  };
  for (const p of sorted) {
    if (c && distanceMeters(c, p) <= STOP_RADIUS_M && p.t - c.end <= MAX_GAP_MS) {
      c.lat = (c.lat * c.n + p.lat) / (c.n + 1);
      c.lng = (c.lng * c.n + p.lng) / (c.n + 1);
      c.n += 1;
      c.end = p.t;
    } else {
      close();
      c = { start: p.t, end: p.t, lat: p.lat, lng: p.lng, n: 1 };
    }
  }
  close();
  return visits;
}

/** "2 h 15 min", "45 min". */
export function durationText(ms: number): string {
  const min = Math.max(1, Math.round(ms / 60_000));
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  return `${h} h${min % 60 ? ` ${min % 60} min` : ''}`;
}

/** Midnight of the day `daysAgo` days before `now`, in the phone's time. */
export function dayStart(daysAgo: number, now: Date = new Date()): Date {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysAgo);
  return d;
}

/** "Hoy", "Ayer", "lunes 14 dic". */
export function dayLabel(daysAgo: number, now: Date = new Date()): string {
  if (daysAgo === 0) return 'Hoy';
  if (daysAgo === 1) return 'Ayer';
  const d = dayStart(daysAgo, now);
  const days = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const months = [
    'ene',
    'feb',
    'mar',
    'abr',
    'may',
    'jun',
    'jul',
    'ago',
    'sept',
    'oct',
    'nov',
    'dic',
  ];
  return `${days[d.getDay()]} ${d.getDate()} ${months[d.getMonth()]}`;
}
