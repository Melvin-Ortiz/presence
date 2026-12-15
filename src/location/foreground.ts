// With the app open, fixes come straight from a foreground watch, not only from the background
// task. On Android the task hands its fixes over through the job scheduler, which can add
// delay; the watch delivers each fix to this JS at once and it is sent at once (handleBatch).
// Both sources feed the same queue, which drops duplicates and anything older than what was sent.
import * as Location from 'expo-location';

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

function onFix(fix: Location.LocationObject) {
  lastFixAt = Date.now();
  void handleBatch([fix], { immediate: true }).catch(() => undefined);
}

async function open(): Promise<void> {
  const perm = await Location.getForegroundPermissionsAsync();
  if (!perm.granted || !(await Location.hasServicesEnabledAsync())) return;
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
  }, 5_000);
}

/** App closed, signed out or deleted: the background task takes over. */
export function stopForegroundWatch(): void {
  wanted = false;
  if (watchdog) clearInterval(watchdog);
  watchdog = null;
  close();
}
