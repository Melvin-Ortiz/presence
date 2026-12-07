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
  if (until === 'infinity') return 'Hasta que la reanudes';
  const t = new Date(until);
  const hhmm = `${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}`;
  return t.toDateString() === now.toDateString() ? `Hasta las ${hhmm}` : `Mañana, ${hhmm}`;
}
