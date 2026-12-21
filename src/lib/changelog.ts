// What changed in each release, newest first. Shown in "Novedades" after an update and in
// Ajustes › Acerca de › Historial de versiones. The newest entry also travels inside the update's
// manifest (app.config.ts → extra.latestRelease) so the running app can say what an update
// brings before applying it. The data lives in releases.json so app.config.ts can read it too.
import releases from './releases.json';

export type Release = {
  /** Unique and increasing; never reuse one. */
  id: string;
  /** Short name shown as the release title. */
  title: string;
  /** ISO date (YYYY-MM-DD). */
  date: string;
  changes: string[];
  /**
   * Ask before applying it and show "Novedades" (policy changes, or a big change the owner
   * confirmed). Without it the update applies by itself when the person enters the app and
   * only shows up in the version history.
   */
  ask?: boolean;
};

export const RELEASES: readonly Release[] = releases as Release[];

export const LATEST_RELEASE: Release = RELEASES[0];

/** "8 dic 2026". */
export function releaseDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  const months = [
    'ene',
    'feb',
    'mar',
    'abr',
    'may',
    'jun',
    'jul',
    'ago',
    'sep',
    'oct',
    'nov',
    'dic',
  ];
  if (!y || !m || !d || m < 1 || m > 12) return iso;
  return `${d} ${months[m - 1]} ${y}`;
}

function isRelease(v: unknown): v is Release {
  if (!v || typeof v !== 'object') return false;
  const r = v as Record<string, unknown>;
  return (
    typeof r.id === 'string' &&
    typeof r.title === 'string' &&
    typeof r.date === 'string' &&
    Array.isArray(r.changes) &&
    r.changes.every((c) => typeof c === 'string') &&
    (r.ask === undefined || typeof r.ask === 'boolean')
  );
}

/**
 * Release notes carried by a downloaded update (expo manifest → extra.expoClient.extra
 * .latestRelease). Null when missing or malformed, e.g. updates published before this existed.
 */
export function releaseFromManifest(manifest: unknown): Release | null {
  const extra = (manifest as { extra?: { expoClient?: { extra?: { latestRelease?: unknown } } } })
    ?.extra?.expoClient?.extra?.latestRelease;
  return isRelease(extra) ? extra : null;
}

type KeyValue = Pick<Storage, 'getItem' | 'setItem'>;
const SEEN_KEY = 'presence.release-seen.v1';

function store(): KeyValue | null {
  return typeof localStorage === 'undefined' ? null : localStorage;
}

/** True when this phone has not shown the notes of `release` yet. */
export function hasUnseenRelease(release: Release = LATEST_RELEASE, s = store()): boolean {
  return s != null && s.getItem(SEEN_KEY) !== release.id;
}

export function markReleaseSeen(release: Release = LATEST_RELEASE, s = store()): void {
  s?.setItem(SEEN_KEY, release.id);
}
