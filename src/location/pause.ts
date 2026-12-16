// Pause options (docs/01-producto.md): 1 h, 8 h, until tomorrow, indefinitely.

export type PauseOption = '1h' | '8h' | 'tomorrow' | 'indefinite';

export const PAUSE_OPTIONS: { id: PauseOption; label: string; short: string }[] = [
  { id: '1h', label: '1 hora', short: '1 hora' },
  { id: '8h', label: '8 horas', short: '8 horas' },
  { id: 'tomorrow', label: 'Hasta mañana (8:00)', short: 'Hasta mañana' },
  { id: 'indefinite', label: 'Hasta que la reanude', short: 'Sin límite' },
];

/** Value for profiles.sharing_paused_until ('infinity' = indefinite). */
export function pauseUntil(option: PauseOption, now: Date = new Date()): string {
  switch (option) {
    case '1h':
      return new Date(now.getTime() + 3_600_000).toISOString();
    case '8h':
      return new Date(now.getTime() + 8 * 3_600_000).toISOString();
    case 'tomorrow': {
      const t = new Date(now);
      t.setDate(t.getDate() + 1);
      t.setHours(8, 0, 0, 0);
      return t.toISOString();
    }
    case 'indefinite':
      return 'infinity';
  }
}

export function isPaused(until: string | null | undefined, now: Date = new Date()): boolean {
  if (!until) return false;
  if (until === 'infinity') return true;
  const t = new Date(until).getTime();
  return Number.isFinite(t) && t > now.getTime();
}

/**
 * The pause that applies in a circle: the one for everyone or the one for that circle,
 * whichever is active and ends later. Null when sharing.
 */
export function effectivePause(
  everyone: string | null | undefined,
  circle: string | null | undefined,
  now: Date = new Date(),
): string | null {
  const active = [everyone, circle].filter((u): u is string => isPaused(u, now));
  if (active.length === 0) return null;
  if (active.includes('infinity')) return 'infinity';
  return active.reduce((a, b) => (new Date(a) >= new Date(b) ? a : b));
}

/** "En pausa hasta las 18:30" / "En pausa indefinida". */
export function pauseLabel(
  until: string | null | undefined,
  now: Date = new Date(),
): string | null {
  if (!isPaused(until, now)) return null;
  if (until === 'infinity') return 'En pausa indefinida';
  const t = new Date(until as string);
  const hhmm = `${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}`;
  const sameDay = t.toDateString() === now.toDateString();
  return sameDay ? `En pausa hasta las ${hhmm}` : `En pausa hasta mañana a las ${hhmm}`;
}

/** When a pause chosen now would end, for the option tiles: "Hasta las 15:30", "Mañana, 8:00". */
export function pauseEndHint(option: PauseOption, now: Date = new Date()): string {
  const until = pauseUntil(option, now);
  if (until === 'infinity') return 'Hasta reanudar';
  const t = new Date(until);
  const hhmm = `${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}`;
  return t.toDateString() === now.toDateString() ? `Hasta las ${hhmm}` : `Mañana, ${hhmm}`;
}

// ---------------------------------------------------------------- redesigned pause screen

const DAYS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

/** A custom pause must end at least this far ahead… */
export const CUSTOM_MIN_MS = 15 * 60_000;
/** …and at most this many days ahead (past that, "Sin límite" says it better). */
export const CUSTOM_MAX_DAYS = 30;
/** The reminder fires this long before the pause ends. */
export const REMINDER_LEAD_MS = 15 * 60_000;

export function hhmm(t: Date): string {
  return `${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}`;
}

function dayDiff(t: Date, now: Date): number {
  const a = new Date(t.getFullYear(), t.getMonth(), t.getDate()).getTime();
  const b = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  return Math.round((a - b) / 86_400_000);
}

/** "hoy" / "mañana" / "lun 14 dic", for a day picker or an end time. */
export function dayLabel(t: Date, now: Date = new Date()): string {
  const diff = dayDiff(t, now);
  if (diff === 0) return 'Hoy';
  if (diff === 1) return 'Mañana';
  return `${DAYS[t.getDay()]} ${t.getDate()} ${MONTHS[t.getMonth()]}`;
}

/** The exact end of a pause: "Hoy, 17:31", "Mañana, 08:00", "lun 14 dic, 08:00". */
export function formatPauseEnd(until: string, now: Date = new Date()): string {
  if (until === 'infinity') return 'Hasta reanudar';
  const t = new Date(until);
  return `${dayLabel(t, now)}, ${hhmm(t)}`;
}

/** Countdown for an active pause: "2 h 15 min", "12 min", "menos de 1 min"; null if none. */
export function remainingLabel(
  until: string | null | undefined,
  now: Date = new Date(),
): string | null {
  if (!until || until === 'infinity' || !isPaused(until, now)) return null;
  const mins = Math.floor((new Date(until).getTime() - now.getTime()) / 60_000);
  if (mins < 1) return 'menos de 1 min';
  const d = Math.floor(mins / 1440);
  const h = Math.floor((mins % 1440) / 60);
  const m = mins % 60;
  if (d > 0) return h > 0 ? `${d} d ${h} h` : `${d} d`;
  if (h > 0) return m > 0 ? `${h} h ${m} min` : `${h} h`;
  return `${m} min`;
}

/** Why a custom end time cannot be used, or null if it is fine. */
export function customPauseError(end: Date, now: Date = new Date()): string | null {
  const ms = end.getTime() - now.getTime();
  if (ms < CUSTOM_MIN_MS) return 'Elige una hora al menos 15 minutos en el futuro.';
  if (ms > CUSTOM_MAX_DAYS * 86_400_000)
    return `Elige una fecha dentro de ${CUSTOM_MAX_DAYS} días.`;
  return null;
}

/** Seconds from now until the "your pause ends soon" reminder; null if it makes no sense. */
export function reminderDelaySeconds(until: string, now: Date = new Date()): number | null {
  if (until === 'infinity') return null;
  const end = new Date(until).getTime();
  if (!Number.isFinite(end)) return null;
  const fireIn = end - REMINDER_LEAD_MS - now.getTime();
  // A pause shorter than ~20 minutes does not need a warning 15 minutes ahead.
  return fireIn >= 5 * 60_000 ? Math.round(fireIn / 1000) : null;
}
