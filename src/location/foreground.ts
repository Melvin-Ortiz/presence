// With the app open, fixes come straight from a foreground watch, not only from the background
// task. On Android the task hands its fixes over through the job scheduler, which can add
// delay; the watch delivers each fix to this JS at once and it is sent at once (handleBatch).
// Both sources feed the same queue, which drops duplicates and anything older than what was sent.
import * as Location from 'expo-location';

import { ensureSharing } from './service';
import { handleBatch } from './upload';

/** Fix pace while the app is open. */
export const WATCH_INTERVAL_MS = 1_000;

/** No fix for this long while open: the watch is restarted (GPS hiccup, provider switched). */
export const WATCH_SILENT_RESTART_MS = 20_000;

let subscription: Location.LocationSubscription | null = null;
let starting: Promise<void> | null = null;
let watchdog: ReturnType<typeof setInterval> | null = null;
let lastFixAt = 0;
let wanted = false;
/** The phone's location switch was off at the last try: turning it on is noticed below. */
let servicesWereOff = false;

/** Fix pace of the watchdog while the watch is down (location off, no permission yet). */
const RETRY_MS = 2_000;

/**
 * Location just turned on (also from the quick settings panel, which tells the app nothing):
 * the background task is restarted and a first position goes out at once. The phone answers
 * first with Wi-Fi or cell towers (tens to hundreds of meters, sent with that accuracy so the
 * map says it is approximate); the watch's GPS fixes replace it as soon as they come.
 */
async function servicesBack(): Promise<void> {
  await ensureSharing().catch(() => false);
  const quick = await Promise.race([
    Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
    new Promise<null>((resolve) => setTimeout(() => resolve(null), 8_000)),
  ]).catch(() => null);
  if (quick && wanted) await handleBatch([quick], { immediate: true }).catch(() => undefined);
}

function onFix(fix: Location.LocationObject) {
  lastFixAt = Date.now();
  void handleBatch([fix], { immediate: true }).catch(() => undefined);
}

async function open(): Promise<void> {
  const perm = await Location.getForegroundPermissionsAsync();
  if (!perm.granted) return;
  if (!(await Location.hasServicesEnabledAsync())) {
    servicesWereOff = true;
    return;
  }
  if (servicesWereOff) {
    servicesWereOff = false;
    void servicesBack();
  }
  const sub = await Location.watchPositionAsync(
    {
      accuracy: Location.Accuracy.BestForNavigation,
      timeInterval: WATCH_INTERVAL_MS,
      distanceInterval: 0,
    },
    onFix,
    // A failed watch is restarted by the watchdog below.
    () => undefined,
  );
  // Closed while it was starting: drop it right away.
  if (!wanted) sub.remove();
  else subscription = sub;
}

function start(): Promise<void> {
  if (subscription || starting) return starting ?? Promise.resolve();
  lastFixAt = Date.now();
  starting = open()
    .catch(() => undefined)
    .finally(() => {
      starting = null;
    });
  return starting;
}

function close(): void {
  subscription?.remove();
  subscription = null;
}

/** Starts the open-app watch (idempotent). Restarts it if it goes silent. */
export function startForegroundWatch(): void {
  wanted = true;
  void start();
  if (watchdog) return;
  watchdog = setInterval(() => {
    if (!wanted) return;
    if (!subscription) void start();
    else if (Date.now() - lastFixAt > WATCH_SILENT_RESTART_MS) {
      close();
      void start();
    }
  }, RETRY_MS);
}

/** App closed, signed out or deleted: the background task takes over. */
export function stopForegroundWatch(): void {
  wanted = false;
  if (watchdog) clearInterval(watchdog);
  watchdog = null;
  close();
}
