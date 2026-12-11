// Connectivity and retry policy shared by React Query, the location queue and the UI.
import NetInfo, { type NetInfoState } from '@react-native-community/netinfo';
import { onlineManager } from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';

import { serviceHealth } from './service-health';

/** Unknown (null) counts as online: better to try than to block on a slow probe. */
export function isOnline(state: Pick<NetInfoState, 'isConnected' | 'isInternetReachable'>) {
  return state.isConnected !== false && state.isInternetReachable !== false;
}

type ErrorLike = { message?: unknown; code?: unknown; status?: unknown; statusCode?: unknown };

/**
 * Only transient failures are worth retrying: no network, timeouts, 5xx and rate limits.
 * Permission (RLS), validation and auth errors fail the same way every time.
 */
export function isTransient(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) return false;
  const e = error as ErrorLike;
  const message = String(e.message ?? '').toLowerCase();
  if (
    message.includes('network request failed') ||
    message.includes('failed to fetch') ||
    message.includes('timed out') ||
    message.includes('timeout') ||
    message.includes('aborted')
  ) {
    return true;
  }
  const status = Number(e.status ?? e.statusCode);
  if (status === 408 || status === 429 || (status >= 500 && status < 600)) return true;
  // PostgREST relays a dropped database connection as PGRST000-PGRST003.
  return /^PGRST00[0-3]$/.test(String(e.code ?? ''));
}

export const MAX_RETRIES = 3;

export function shouldRetry(failureCount: number, error: unknown): boolean {
  const transient = isTransient(error);
  // Online and still failing: maybe the server is down. service-health checks and tells.
  if (transient) serviceHealth.suspect();
  return failureCount < MAX_RETRIES && transient;
}

/** 1 s, 2 s, 4 s… capped at 15 s. */
export function retryDelay(attempt: number): number {
  return Math.min(1_000 * 2 ** attempt, 15_000);
}

/** React Query pauses queries and mutations while offline and resumes them on reconnect. */
export function connectNetwork(): void {
  onlineManager.setEventListener((setOnline) =>
    NetInfo.addEventListener((state) => setOnline(isOnline(state))),
  );
}

export function useOnline(): boolean {
  return useSyncExternalStore(
    (cb) => onlineManager.subscribe(cb),
    () => onlineManager.isOnline(),
  );
}
