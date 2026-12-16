// Pure rules for the alerts outbox (D35), tested without native modules.
// Every alert (SOS, "Llegué", places, low battery) goes through the outbox: with no signal it
// waits on the phone and goes out as soon as there is a connection, without duplicates.
import type { LocationEvent } from '../../../supabase/functions/_shared/notify-rules';

export type Point = { lat: number; lng: number; accuracy_m: number | null };

/** Who hears it. "live" = circles where I am not paused; resolved when it is sent. */
export type Target =
  { kind: 'all' } | { kind: 'live' } | { kind: 'circle'; circleId: string; onlyIfLive: boolean };

export type OutboxItem = {
  id: string;
  event: LocationEvent;
  target: Target;
  point: Point | null;
  text: string | null;
  extra: { place?: string; battery?: number; crash?: boolean; since?: number };
  /** When it happened (ms). */
  at: number;
  /** Message id per chat, fixed before the first try so a retry never duplicates. */
  ids: Record<string, string> | null;
  tries: number;
};

/** After this long an alert is no longer useful and is dropped instead of sent. */
export const MAX_AGE_MS: Record<LocationEvent, number> = {
  sos: 24 * 3_600_000,
  arrived: 2 * 3_600_000,
  battery_low: 2 * 3_600_000,
  place_arrived: 6 * 3_600_000,
  place_left: 6 * 3_600_000,
  trip: 3_600_000,
  meeting_point: 3_600_000,
  still: 6 * 3_600_000,
};

/** Sent this much later than it happened, the message says when it was. */
export const LATE_AFTER_MS = 2 * 60_000;

export const MAX_ITEMS = 50;

export function isExpired(item: OutboxItem, now: number): boolean {
  return now - item.at > MAX_AGE_MS[item.event] || item.at - now > 5 * 60_000;
}

/** Adds an item, dropping expired ones and, past the cap, the oldest that is not an SOS. */
export function addItem(items: readonly OutboxItem[], item: OutboxItem, now: number): OutboxItem[] {
  const next = [...items.filter((i) => !isExpired(i, now)), item];
  while (next.length > MAX_ITEMS) {
    const drop = next.findIndex((i) => i.event !== 'sos');
    next.splice(drop >= 0 ? drop : 0, 1);
  }
  return next;
}

/** "8:05 a. m." style clock in the phone's time, for late messages. */
export function clockText(at: number): string {
  const d = new Date(at);
  const h = d.getHours();
  const m = String(d.getMinutes()).padStart(2, '0');
  return `${h % 12 || 12}:${m} ${h < 12 ? 'a. m.' : 'p. m.'}`;
}

/** The text to send: the original, plus the time it happened when it goes out late. */
export function textToSend(item: OutboxItem, now: number): string | null {
  if (item.text == null) return null;
  if (now - item.at <= LATE_AFTER_MS) return item.text;
  return `${item.text.replace(/\.$/, '')} (a las ${clockText(item.at)}, sin señal).`;
}

/** Waits between automatic retries: 5 s, 10 s, 20 s… up to 2 min. */
export function retryDelay(tries: number): number {
  return Math.min(120_000, 5_000 * 2 ** Math.max(0, tries - 1));
}

/** Random v4 UUID (message ids chosen by the phone). */
export function uuid(random: () => number = Math.random): string {
  const hex = Array.from({ length: 32 }, () => Math.floor(random() * 16));
  hex[12] = 4;
  hex[16] = (hex[16] & 0x3) | 0x8;
  const s = hex.map((n) => n.toString(16)).join('');
  return `${s.slice(0, 8)}-${s.slice(8, 12)}-${s.slice(12, 16)}-${s.slice(16, 20)}-${s.slice(20)}`;
}
