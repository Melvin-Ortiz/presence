// Tells "your phone is offline" apart from "Presence is down" (docs/INCIDENTES.md).
// Nothing runs while things work: a transient error with the phone online starts a probe of
// the server's health check every 20 s. Two failed probes in a row mark the service as down,
// and the first answer marks it as up again and stops probing.
import { onlineManager } from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';

import { readPublicEnv } from '@/config/env';
import { SITE_URL } from '@/lib/site';

export const PROBE_EVERY_MS = 20_000;
const PROBE_TIMEOUT_MS = 8_000;
export const STATUS_PAGE_URL = `${SITE_URL}estado/`;

export type Health = 'ok' | 'checking' | 'down';
type Ping = () => Promise<boolean>;

/** The server answers (any status below 500): it is up, whatever the answer says. */
export async function pingServer(fetchImpl: typeof fetch = fetch): Promise<boolean> {
  const env = readPublicEnv();
  if (!env.ok) return true;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), PROBE_TIMEOUT_MS);
  try {
    const res = await fetchImpl(`${env.env.supabaseUrl}/rest/v1/rpc/status_ping`, {
      method: 'POST',
      headers: {
        apikey: env.env.supabasePublishableKey,
        'Content-Type': 'application/json',
      },
      body: '{}',
      signal: controller.signal,
    });
    return res.status < 500;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

export function createServiceHealth(ping: Ping, isOnline: () => boolean) {
  let state: Health = 'ok';
  let failures = 0;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let running = false;
  const listeners = new Set<() => void>();

  const set = (next: Health) => {
    if (next === state) return;
    state = next;
    listeners.forEach((l) => l());
  };

  const stop = () => {
    if (timer) clearTimeout(timer);
    timer = null;
  };

  const probe = async () => {
    timer = null;
    if (running) return;
    // Offline is the offline banner's job; try again once the phone is back.
    if (!isOnline()) {
      failures = 0;
      set('ok');
      return;
    }
    running = true;
    const up = await ping();
    running = false;
    if (up) {
      failures = 0;
      set('ok');
      return;
    }
    failures += 1;
    set(failures >= 2 ? 'down' : 'checking');
    timer = setTimeout(probe, PROBE_EVERY_MS);
  };

  return {
    /** A request failed in a way that could be the server: check, unless already checking. */
    suspect() {
      if (!isOnline() || timer || running) return;
      if (state === 'ok') set('checking');
      void probe();
    },
    get: () => state,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    reset() {
      stop();
      failures = 0;
      running = false;
      set('ok');
    },
  };
}

export const serviceHealth = createServiceHealth(
  () => pingServer(),
  () => onlineManager.isOnline(),
);

/** True while the phone is online but Presence's server does not answer. */
export function useServiceDown(): boolean {
  return useSyncExternalStore(serviceHealth.subscribe, () => serviceHealth.get() === 'down');
}
