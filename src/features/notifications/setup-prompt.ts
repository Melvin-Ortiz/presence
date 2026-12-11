// Optional, gentle reminder to set up ntfy (docs/AVISOS-ALTERNATIVAS.md). Without an Apple
// Developer account there is no APNs, so message alerts with the app closed go through the free
// ntfy app. Nothing here can tell whether the person really subscribed (ntfy has no callback), so
// "done" is what they tell us, or a test alert that was sent from their own phone.
//
// Pacing: first right after the onboarding, then at most once a day at first and further apart
// each time, and it stops after MAX_SHOWS or when the person says no thanks.
export type SetupStatus = 'pending' | 'done' | 'never';

export type SetupState = {
  status: SetupStatus;
  /** Times the prompt was shown. */
  shown: number;
  /** When it was last shown (ms since epoch), null if never. */
  lastShownAt: number | null;
};

export const DAY_MS = 86_400_000;
export const MAX_SHOWS = 6;

const EMPTY: SetupState = { status: 'pending', shown: 0, lastShownAt: null };

type KeyValue = Pick<Storage, 'getItem' | 'setItem'>;

// One per account: the ntfy topic belongs to the person, not to the phone.
function keyFor(userId: string): string {
  return `presence.ntfy-setup.v1.${userId}`;
}

function defaultStore(): KeyValue | null {
  return typeof localStorage === 'undefined' ? null : localStorage;
}

/** Wait after the n-th showing before the next one: 1 day, then 3, then a week. */
export function gapAfterShows(shown: number): number {
  if (shown <= 1) return DAY_MS;
  if (shown === 2) return 3 * DAY_MS;
  return 7 * DAY_MS;
}

export function shouldShowSetupPrompt(state: SetupState, now: number): boolean {
  if (state.status !== 'pending' || state.shown >= MAX_SHOWS) return false;
  if (state.lastShownAt == null) return true;
  // A clock set back never shows it early.
  return now - state.lastShownAt >= gapAfterShows(state.shown);
}

export function readSetupState(userId: string, s: KeyValue | null = defaultStore()): SetupState {
  const raw = s?.getItem(keyFor(userId));
  if (!raw) return EMPTY;
  try {
    const v = JSON.parse(raw) as Partial<SetupState>;
    const status: SetupStatus = v.status === 'done' || v.status === 'never' ? v.status : 'pending';
    const shown = typeof v.shown === 'number' && v.shown >= 0 ? Math.floor(v.shown) : 0;
    const lastShownAt = typeof v.lastShownAt === 'number' ? v.lastShownAt : null;
    return { status, shown, lastShownAt };
  } catch {
    return EMPTY;
  }
}

function write(userId: string, state: SetupState, s: KeyValue | null) {
  s?.setItem(keyFor(userId), JSON.stringify(state));
}

/** Counts a showing. Also used when the person already landed on the guide by themselves. */
export function markSetupShown(
  userId: string,
  now: number = Date.now(),
  s: KeyValue | null = defaultStore(),
): void {
  const cur = readSetupState(userId, s);
  write(userId, { ...cur, shown: cur.shown + 1, lastShownAt: now }, s);
}

/** They have it set up (their word, or a test alert that went out). */
export function markSetupDone(userId: string, s: KeyValue | null = defaultStore()): void {
  write(userId, { ...readSetupState(userId, s), status: 'done' }, s);
}

/** "No me interesa": never ask again. The guide stays in Ajustes › Avisos de mensajes. */
export function markSetupNever(userId: string, s: KeyValue | null = defaultStore()): void {
  write(userId, { ...readSetupState(userId, s), status: 'never' }, s);
}
