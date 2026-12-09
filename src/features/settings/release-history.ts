import type { Release } from '@/lib/changelog';

const MONTHS = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

function fold(s: string): string {
  return s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

/**
 * Releases whose number, title or a change contains every word of `query` (accents and case
 * ignored). Each result keeps only the matching changes, unless the title or number matched.
 */
export function searchReleases(releases: readonly Release[], query: string): Release[] {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return [...releases];
  const hit = (text: string) => words.every((w) => fold(text).includes(w));
  const out: Release[] = [];
  for (const r of releases) {
    if (hit(`${r.id} ${r.title}`)) {
      out.push(r);
      continue;
    }
    const changes = r.changes.filter((c) => hit(`${r.title} ${c}`));
    if (changes.length > 0) out.push({ ...r, changes });
  }
  return out;
}

export type MonthGroup = { key: string; label: string; releases: Release[] };

/** Consecutive releases of the same month, keeping their order ("Diciembre 2026"). */
export function groupByMonth(releases: readonly Release[]): MonthGroup[] {
  const groups: MonthGroup[] = [];
  for (const r of releases) {
    const [y, m] = r.date.split('-').map(Number);
    const key = `${y}-${m}`;
    const last = groups[groups.length - 1];
    if (last?.key === key) last.releases.push(r);
    else
      groups.push({
        key,
        label: m >= 1 && m <= 12 ? `${MONTHS[m - 1]} ${y}` : r.date,
        releases: [r],
      });
  }
  return groups;
}

/** Totals for the summary card. `since` is the date of the oldest release. */
export function releaseStats(releases: readonly Release[]): {
  versions: number;
  changes: number;
  since: string | null;
} {
  return {
    versions: releases.length,
    changes: releases.reduce((n, r) => n + r.changes.length, 0),
    since: releases.length ? releases[releases.length - 1].date : null,
  };
}
