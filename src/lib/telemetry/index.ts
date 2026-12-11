// Telemetry for the app: product events and error reports to our own Supabase project
// (no third-party SDK). Consent and the catalog are enforced again by the server.
import 'expo-sqlite/localStorage/install';

import Constants from 'expo-constants';
import * as Updates from 'expo-updates';
import { AppState, Platform } from 'react-native';

import { supabase } from '@/lib/supabase';

import type { EventName, EventProps } from './catalog';
import { createTelemetry, type ErrorSource } from './core';

export { bucket } from './catalog';
export type { EventName } from './catalog';

function randomId(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

/** Which build or update is running: the commit for EAS updates and CI builds. */
export const release: string =
  process.env.EXPO_PUBLIC_RELEASE?.slice(0, 40) ||
  (Updates.isEmbeddedLaunch ? 'embedded' : (Updates.updateId?.slice(0, 8) ?? 'dev'));
const appVersion = Constants.expoConfig?.version ?? '0.0.0';
const platform = Platform.OS === 'ios' || Platform.OS === 'android' ? Platform.OS : 'web';
const osVersion = String(Platform.Version).slice(0, 20);

async function rpc(name: string, args: Record<string, unknown>) {
  const { error } = await supabase.rpc(name, args);
  if (error) throw error;
}

const telemetry = createTelemetry({
  now: () => Date.now(),
  randomId,
  storage: localStorage,
  sendEvents: (events) =>
    rpc('track_events', { events, app_version: appVersion, release, platform }),
  sendErrors: (errors) =>
    rpc('report_errors', {
      errors,
      app_version: appVersion,
      release,
      platform,
      os_version: osVersion,
    }),
});

export function track<N extends EventName>(name: N, props?: EventProps<N>) {
  try {
    telemetry.track(name, props);
  } catch {
    // Telemetry never breaks the app.
  }
}

export function captureError(
  error: unknown,
  options?: { source?: ErrorSource; fatal?: boolean; screen?: string },
) {
  try {
    telemetry.captureError(error, options);
    // Errors go out soon: a crash may end the process.
    setTimeout(() => void telemetry.flush(), 1500);
  } catch {
    // Same.
  }
}

export const setTelemetryUser = telemetry.setUser;
export const setTelemetryConsent = telemetry.setConsent;
export const clearTelemetry = telemetry.clear;
export const flushTelemetry = telemetry.flush;
export function telemetrySessionId() {
  return telemetry.sessionId;
}

let started = false;

/** Starts the lifecycle hooks once, from the root layout. */
export function startTelemetry() {
  if (started) return;
  started = true;

  // Uncaught JS errors: report, then let React Native handle them as before.
  const errorUtils = (
    globalThis as {
      ErrorUtils?: {
        getGlobalHandler(): (e: unknown, fatal?: boolean) => void;
        setGlobalHandler(h: (e: unknown, fatal?: boolean) => void): void;
      };
    }
  ).ErrorUtils;
  if (errorUtils) {
    const previous = errorUtils.getGlobalHandler();
    errorUtils.setGlobalHandler((error, fatal) => {
      telemetry.captureError(error, { source: 'global', fatal: Boolean(fatal) });
      void telemetry.flush();
      previous(error, fatal);
    });
  }

  // Unhandled promise rejections (Hermes).
  const hermes = (
    globalThis as {
      HermesInternal?: {
        enablePromiseRejectionTracker?: (o: {
          allRejections: boolean;
          onUnhandled: (id: number, error: unknown) => void;
        }) => void;
      };
    }
  ).HermesInternal;
  if (!__DEV__) {
    hermes?.enablePromiseRejectionTracker?.({
      allRejections: true,
      onUnhandled: (_id, error) => captureError(error, { source: 'promise' }),
    });
  }

  telemetry.foreground(true);
  AppState.addEventListener('change', (state) => {
    if (state === 'active') telemetry.foreground(false);
    else if (state === 'background') telemetry.background();
  });
  setInterval(() => void telemetry.flush(), 30_000);
  void telemetry.flush();
}
