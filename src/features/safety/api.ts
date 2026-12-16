// Automatic safety notices (D36): possible crash and "still for a long time". They run with
// every batch of fixes, also with the app closed, and work without network (outbox).
import * as Notifications from 'expo-notifications';

import { sendAlert } from '@/features/alerts/outbox';
import { cachedPlaces } from '@/features/places/api';
import { distanceMeters } from '@/features/map/geo';
import { tripTick } from '@/features/trips/api';
import type { RawLocation } from '@/location/batch';

import {
  CRASH_ANSWER_MS,
  drivingOnAfterCrash,
  looksLikeCrash,
  stillStep,
  type Fix,
  type StillState,
} from './rules';

const RECENT_KEY = 'presence.safety_recent.v1';
const STILL_KEY = 'presence.safety_still.v1';
const CRASH_KEY = 'presence.crash_pending.v1';
const SETTINGS_KEY = 'presence.safety_settings.v1';
const CRASH_NOTIFICATION = 'presence-crash-check';

export type SafetySettings = { crash: boolean; still: boolean };

/** Crash detection on by default (it asks before sending); the still notice is opt-in. */
export function safetySettings(): SafetySettings {
  try {
    return { crash: true, still: false, ...JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}') };
  } catch {
    return { crash: true, still: false };
  }
}

export function saveSafetySettings(s: SafetySettings): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
}

/** Family mode forces the still notice for minors (D37). Saved: the task runs without UI. */
const FORCED_STILL_KEY = 'presence.safety_forced_still.v1';
export function forceStillNotice(circleIds: string[]): void {
  if (circleIds.length > 0) localStorage.setItem(FORCED_STILL_KEY, JSON.stringify(circleIds));
  else localStorage.removeItem(FORCED_STILL_KEY);
}
/** The family circles that must be told (never the minor's other circles). */
function forcedStillCircles(): string[] {
  const v = read<unknown>(FORCED_STILL_KEY, []);
  return Array.isArray(v) ? (v as string[]) : [];
}

function read<T>(key: string, fallback: T): T {
  try {
    return (JSON.parse(localStorage.getItem(key) ?? 'null') as T) ?? fallback;
  } catch {
    return fallback;
  }
}

type PendingCrash = { at: number; lat: number; lng: number; accuracy: number | null };

export function pendingCrash(): PendingCrash | null {
  return read<PendingCrash | null>(CRASH_KEY, null);
}

/** "Estoy bien": no SOS. */
export async function cancelCrash(): Promise<void> {
  localStorage.removeItem(CRASH_KEY);
  await Notifications.dismissNotificationAsync(CRASH_NOTIFICATION).catch(() => undefined);
}

/** "Pedir ayuda", or no answer in time: the SOS goes to every circle, even while paused. */
export async function sendCrashSos(): Promise<void> {
  const c = pendingCrash();
  localStorage.removeItem(CRASH_KEY);
  await Notifications.dismissNotificationAsync(CRASH_NOTIFICATION).catch(() => undefined);
  await sendAlert({
    event: 'sos',
    target: { kind: 'all' },
    point: c ? { lat: c.lat, lng: c.lng, accuracy_m: c.accuracy } : null,
    text: c ? null : '🚨 SOS: posible choque. No respondí al aviso.',
    extra: { crash: true },
  });
}

async function askIfOk(): Promise<void> {
  await Notifications.scheduleNotificationAsync({
    identifier: CRASH_NOTIFICATION,
    content: {
      title: '¿Estás bien?',
      body: 'Parece que tuviste un choque. Si no respondes en 1 minuto, enviaremos un SOS a tus círculos.',
      data: { url: 'presence://crash-check' },
      priority: Notifications.AndroidNotificationPriority.MAX,
      sound: true,
    },
    trigger: null,
  });
}

function toFix(l: RawLocation): Fix {
  const s = l.coords.speed;
  const a = l.coords.accuracy;
  return {
    lat: l.coords.latitude,
    lng: l.coords.longitude,
    speed: s != null && s >= 0 ? s : null,
    accuracy: a != null && a >= 0 ? a : null,
    at: l.timestamp,
  };
}

let running = false;

/**
 * Each batch of raw fixes (before smoothing, which would blur a sudden stop) and the best
 * smoothed one. Never throws: a safety check must not break the location upload.
 */
export async function safetyTick(userId: string, raw: readonly RawLocation[]): Promise<void> {
  if (running || raw.length === 0) return;
  running = true;
  try {
    const fixes = raw.map(toFix).sort((a, b) => a.at - b.at);
    const last = fixes[fixes.length - 1];
    const settings = safetySettings();

    // A crash already pending: no answer in a minute sends the SOS.
    const crash = pendingCrash();
    if (crash && drivingOnAfterCrash(crash.at, fixes)) await cancelCrash();
    else if (crash && Date.now() - crash.at >= CRASH_ANSWER_MS) await sendCrashSos();

    if (settings.crash && !crash) {
      const recent = [...read<Fix[]>(RECENT_KEY, []), ...fixes]
        .filter((f) => last.at - f.at <= 30_000)
        .slice(-12);
      localStorage.setItem(RECENT_KEY, JSON.stringify(recent));
      if (looksLikeCrash(recent)) {
        localStorage.setItem(
          CRASH_KEY,
          JSON.stringify({ at: Date.now(), lat: last.lat, lng: last.lng, accuracy: last.accuracy }),
        );
        localStorage.removeItem(RECENT_KEY);
        await askIfOk().catch(() => undefined);
      }
    }

    const forced = forcedStillCircles();
    if (settings.still || forced.length > 0) {
      const inside = cachedPlaces().some((p) => distanceMeters(p, last) <= p.radius_m);
      const step = stillStep(read<StillState>(STILL_KEY, null), last, inside);
      localStorage.setItem(STILL_KEY, JSON.stringify(step.state));
      if (step.alert && step.state) {
        const targets = settings.still
          ? [{ kind: 'live' as const }]
          : forced.map((circleId) => ({ kind: 'circle' as const, circleId, onlyIfLive: true }));
        for (const target of targets) {
          await sendAlert({
            event: 'still',
            target,
            point: { lat: step.state.lat, lng: step.state.lng, accuracy_m: last.accuracy },
            text: null,
            extra: { since: step.state.since },
          });
        }
      }
    }

    await tripTick(userId, {
      lat: last.lat,
      lng: last.lng,
      accuracy_m: last.accuracy,
      speed: last.speed,
    });
  } catch {
    // Next batch tries again.
  } finally {
    running = false;
  }
}

/** Sign-out: nothing of this person stays on the phone. */
export function forgetSafety(): void {
  for (const k of [RECENT_KEY, STILL_KEY, CRASH_KEY, FORCED_STILL_KEY]) localStorage.removeItem(k);
}
