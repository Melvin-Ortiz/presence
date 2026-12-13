// Pure texts for the circle detail screen (docs/10, "Rediseño del detalle de círculo"). Tested.
import type { CircleMember } from '@/lib/types';

import { circleArtInfo } from './circle-art-list';

export function peopleLabel(n: number): string {
  return n === 1 ? '1 persona' : `${n} personas`;
}

/** Time left on an invite, or null once it has expired (never shown as active then). */
export function inviteExpiry(expiresAt: string, now = new Date()): string | null {
  const ms = new Date(expiresAt).getTime() - now.getTime();
  if (ms <= 0) return null;
  const minutes = Math.ceil(ms / 60_000);
  if (minutes < 60) return `Caduca en ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  return `Caduca en ${hours} h`;
}

export function joinedLabel(joinedAt: string, now = new Date()): string {
  const d = new Date(joinedAt);
  const sameYear = d.getFullYear() === now.getFullYear();
  const date = d.toLocaleDateString('es', {
    day: 'numeric',
    month: 'short',
    ...(sameYear ? {} : { year: 'numeric' }),
  });
  return `Se unió el ${date}`;
}

/**
 * What leaving really does, mirroring private.after_circle_member_deleted: the last member
 * deletes the circle; the last admin hands it to the longest-standing member.
 */
export function leaveConsequence(members: readonly CircleMember[], me: string): string {
  const base = 'Dejarás de ver a sus miembros y ellos a ti. También saldrás de su chat.';
  const others = members.filter((m) => m.user_id !== me);
  if (others.length === 0) {
    return `${base} Eres la única persona: el círculo se eliminará.`;
  }
  const iAmAdmin = members.some((m) => m.user_id === me && m.role === 'admin');
  const otherAdmin = others.some((m) => m.role === 'admin');
  if (iAmAdmin && !otherAdmin) {
    const heir = [...others].sort(
      (a, b) => a.joined_at.localeCompare(b.joined_at) || a.user_id.localeCompare(b.user_id),
    )[0];
    const name = heir.profile?.display_name ?? 'el miembro más antiguo';
    return `${base} ${name} pasará a administrarlo.`;
  }
  return base;
}

export function memberCountLabel(n: number): string {
  return n === 1 ? '1 miembro' : `${n} miembros`;
}

/** Up to two letters for the circle's emblem: "Familia Pérez" → "FP", "Probador" → "PR". */
export function circleInitials(name: string): string {
  const words = name
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return '·';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

/**
 * The circle's own colors (not any member's): a stable pick from brand-compatible gradients,
 * so "Familia" and "Trabajo" look different at a glance. White text reads ≥ 3:1 on each.
 */
export const EMBLEMS: readonly (readonly [string, string])[] = [
  ['#4F46E5', '#7C3AED'],
  ['#2563EB', '#4F46E5'],
  ['#7C3AED', '#A21CAF'],
  ['#0369A1', '#4F46E5'],
  ['#4338CA', '#0E7490'],
];

/** Solid colors an admin can pick; white initials read at least 3:1 on each. */
export const EMBLEM_COLORS = [
  '#4F46E5',
  '#0369A1',
  '#047857',
  '#C2410C',
  '#BE185D',
  '#7C3AED',
  '#475569',
  '#111827',
] as const;

export type EmblemLook =
  | { kind: 'gradient'; colors: readonly [string, string] }
  | { kind: 'solid'; color: string }
  | { kind: 'art'; id: string }
  | { kind: 'photo'; path: string };

/**
 * What the circle shows: its chosen gradient, color or photo (circles.emblem), or the stable
 * gradient picked from its id. Unknown values fall back to that default.
 */
export function emblemLook(emblem: string | null | undefined, circleId: string): EmblemLook {
  const fallback: EmblemLook = { kind: 'gradient', colors: circleEmblem(circleId) };
  if (!emblem) return fallback;
  const [kind, value] = [emblem.slice(0, 2), emblem.slice(2)];
  if (kind === 'g:') {
    const colors = EMBLEMS[Number(value)];
    return /^\d{1,2}$/.test(value) && colors ? { kind: 'gradient', colors } : fallback;
  }
  if (kind === 's:')
    return /^#[0-9A-Fa-f]{6}$/.test(value) ? { kind: 'solid', color: value } : fallback;
  if (kind === 'a:') return circleArtInfo(value) ? { kind: 'art', id: value } : fallback;
  if (kind === 'p:')
    return value.startsWith(`${circleId}/`) ? { kind: 'photo', path: value } : fallback;
  return fallback;
}

export function circleEmblem(circleId: string): readonly [string, string] {
  let h = 0;
  for (const ch of circleId) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return EMBLEMS[h % EMBLEMS.length];
}

/** "dic 2026": when the circle was created, short enough for a stat tile. */
export function createdLabel(iso: string | undefined): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (!Number.isFinite(d.getTime())) return null;
  const months = 'ene feb mar abr may jun jul ago sep oct nov dic'.split(' ');
  return `${months[d.getMonth()]} ${d.getFullYear()}`;
}

/** Members matching a search, by display name, accents ignored. */
export function filterMembers<T extends { profile: { display_name: string | null } | null }>(
  members: readonly T[],
  query: string,
): T[] {
  const fold = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  const q = fold(query.trim());
  if (!q) return [...members];
  return members.filter((m) => fold(m.profile?.display_name ?? '').includes(q));
}
