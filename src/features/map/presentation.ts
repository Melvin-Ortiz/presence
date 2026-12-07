// Pure helpers for the map screen redesign (docs/10, "Rediseño del mapa"). Tested.
import { isPaused } from '@/location/pause';
import { formatAgo, isStale } from '@/location/time';

import type { MapMember } from './model';

type Ionicon =
  | 'battery-charging-outline'
  | 'battery-full-outline'
  | 'battery-half-outline'
  | 'battery-dead-outline';

export function membersLabel(n: number): string {
  return n === 1 ? '1 miembro' : `${n} miembros`;
}

export function sharingLabel(members: readonly MapMember[], now = new Date()): string {
  const sharing = members.filter(
    (m) => m.location && !isPaused(m.sharing_paused_until, now),
  ).length;
  if (sharing === 0) return 'Nadie comparte su ubicación ahora';
  if (sharing === members.length) {
    return sharing === 1 ? 'Comparte su ubicación' : 'Todos comparten su ubicación';
  }
  return `${sharing} de ${members.length} comparten su ubicación`;
}

export function pendingLabel(n: number): string {
  return n === 1 ? '1 ubicación pendiente' : `${n} ubicaciones pendientes`;
}

export type Presence = { label: string; tone: 'ok' | 'warn' | 'neutral' };

/** Short state chip: never color alone, always a word. */
export function presenceOf(m: MapMember, now = new Date()): Presence {
  if (isPaused(m.sharing_paused_until, now)) return { label: 'En pausa', tone: 'neutral' };
  const at = m.location?.recorded_at;
  if (!at) return { label: 'Sin ubicación', tone: 'neutral' };
  if (isStale(at, now)) return { label: capitalize(formatAgo(at, now)), tone: 'warn' };
  return { label: 'En línea', tone: 'ok' };
}

export function updatedLabel(m: MapMember, now = new Date()): string {
  const at = m.location?.recorded_at;
  if (!at) return 'Todavía no ha compartido su ubicación';
  const ago = formatAgo(at, now);
  return ago === 'hace un momento' ? 'Actualizado ahora' : `Actualizado ${ago}`;
}

export function batteryChip(
  level: number | null | undefined,
  charging: boolean | null | undefined,
): { label: string; icon: Ionicon } {
  if (level == null) return { label: 'Sin datos', icon: 'battery-dead-outline' };
  const pct = Math.round(level * 100);
  const icon: Ionicon = charging
    ? 'battery-charging-outline'
    : pct >= 70
      ? 'battery-full-outline'
      : pct >= 20
        ? 'battery-half-outline'
        : 'battery-dead-outline';
  return { label: `${pct} %`, icon };
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/**
 * Snap heights of the member sheet. The sheet never grows past its content (a circle of one
 * does not get a full-screen empty panel) nor above the floating header.
 */
export function sheetSnaps(input: {
  screen: number;
  topInset: number;
  bottomInset: number;
  peek: number;
  list: number;
}): { max: number; snaps: number[] } {
  const max = Math.round(input.screen - input.topInset - HEADER_ROOM);
  const collapsed = Math.min(max, Math.round(input.peek + input.bottomInset));
  const full = Math.min(max, Math.round(input.peek + input.list + input.bottomInset));
  const half = Math.min(full, Math.round(input.screen * 0.58));
  const snaps = [collapsed];
  if (half - snaps[snaps.length - 1] >= MIN_STEP) snaps.push(half);
  if (full - snaps[snaps.length - 1] >= MIN_STEP) snaps.push(full);
  return { max, snaps };
}

/** Space kept above the sheet for the circle pill and the "En vivo" pill. */
export const HEADER_ROOM = 72;
const MIN_STEP = 64;

/** Nearest snap after a drag, biased by the fling velocity (px/s, negative = up). */
export function nearestSnap(height: number, velocity: number, snaps: readonly number[]): number {
  'worklet';
  const projected = height - velocity * 0.15;
  let best = snaps[0];
  for (const s of snaps) if (Math.abs(s - projected) < Math.abs(best - projected)) best = s;
  return best;
}
