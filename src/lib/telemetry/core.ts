// The telemetry client without React Native: queues, consent, sessions and batching.
// src/lib/telemetry/index.ts wires it to Supabase, storage and the app lifecycle.
import { cleanProps, type EventName, type EventProps, type PropValue } from './catalog';
import { fingerprintOf, scrub } from './fingerprint';

export type QueuedEvent = {
  name: EventName;
  props: Record<string, PropValue>;
  session_id: string;
  occurred_at: string;
};

export type QueuedError = {
  fingerprint: string;
  name: string;
  message: string;
  stack?: string;
  fatal: boolean;
  source: ErrorSource;
  screen?: string;
  occurred_at: string;
};

export type ErrorSource = 'global' | 'boundary' | 'promise' | 'query' | 'manual';

export type Storage = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
};

export type TelemetryDeps = {
  now(): number;
  randomId(): string;
  storage: Storage;
  sendEvents(events: QueuedEvent[]): Promise<void>;
  sendErrors(errors: QueuedError[]): Promise<void>;
};

export const SESSION_GAP_MS = 30 * 60 * 1000;
const MAX_EVENTS = 200;
const MAX_ERRORS = 50;
const EVENT_BATCH = 50;
const ERROR_BATCH = 20;
const ERRORS_PER_SESSION = 25;
const SAME_ERROR_MS = 60 * 1000;
const EVENTS_KEY = 'presence.telemetry.events';
const ERRORS_KEY = 'presence.telemetry.errors';

function load<T>(storage: Storage, key: string): T[] {
  try {
    const raw = storage.getItem(key);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

export function createTelemetry(deps: TelemetryDeps) {
  let events = load<QueuedEvent>(deps.storage, EVENTS_KEY);
  let errors = load<QueuedError>(deps.storage, ERRORS_KEY);
  let userId: string | null = null;
  // Until the settings load, events wait in the queue; errors are sent (the default is on).
  let analytics: boolean | null = null;
  let crashReports = true;
  let sessionId = deps.randomId();
  let lastActive = 0;
  let errorsThisSession = 0;
  const recentErrors = new Map<string, number>();
  let flushing = false;

  function save() {
    try {
      deps.storage.setItem(EVENTS_KEY, JSON.stringify(events));
      deps.storage.setItem(ERRORS_KEY, JSON.stringify(errors));
    } catch {
      // Full or unavailable storage: the queues still live in memory.
    }
  }

  function track<N extends EventName>(name: N, props?: EventProps<N>) {
    if (analytics === false) return;
    events.push({
      name,
      props: cleanProps(name, props as Record<string, unknown> | undefined),
      session_id: sessionId,
      occurred_at: new Date(deps.now()).toISOString(),
    });
    if (events.length > MAX_EVENTS) events = events.slice(-MAX_EVENTS);
    save();
  }

  function captureError(
    error: unknown,
    options: { source?: ErrorSource; fatal?: boolean; screen?: string } = {},
  ) {
    if (!crashReports) return;
    const e = error instanceof Error ? error : new Error(String(error));
    const name = scrub(e.name || 'Error', 80);
    const message = scrub(e.message || '(sin mensaje)', 300);
    const stack = e.stack ? scrub(e.stack, 4000) : undefined;
    const fingerprint = fingerprintOf(name, message, stack);
    const now = deps.now();
    // A render loop or a retry storm reports the same error once a minute at most.
    const last = recentErrors.get(fingerprint);
    if (last !== undefined && now - last < SAME_ERROR_MS) return;
    if (errorsThisSession >= ERRORS_PER_SESSION) return;
    recentErrors.set(fingerprint, now);
    errorsThisSession += 1;
    errors.push({
      fingerprint,
      name,
      message,
      stack,
      fatal: options.fatal ?? false,
      source: options.source ?? 'manual',
      screen: options.screen,
      occurred_at: new Date(now).toISOString(),
    });
    if (errors.length > MAX_ERRORS) errors = errors.slice(-MAX_ERRORS);
    save();
  }

  /** The app came to the foreground. Starts a new session after 30 minutes away. */
  function foreground(cold: boolean) {
    const now = deps.now();
    if (cold || now - lastActive > SESSION_GAP_MS) {
      sessionId = deps.randomId();
      errorsThisSession = 0;
      track('session_started');
    }
    lastActive = now;
    track('app_opened', { cold });
  }

  function background() {
    lastActive = deps.now();
    void flush();
  }

  /** Sends what is queued. Events need a signed-in person who allows analytics. */
  async function flush() {
    if (flushing) return;
    flushing = true;
    try {
      if (errors.length > 0 && crashReports) {
        const batch = errors.slice(0, ERROR_BATCH);
        await deps.sendErrors(batch);
        errors = errors.slice(batch.length);
        save();
      }
      while (userId && analytics === true && events.length > 0) {
        const batch = events.slice(0, EVENT_BATCH);
        await deps.sendEvents(batch);
        events = events.slice(batch.length);
        save();
      }
    } catch {
      // Offline or server error: everything stays queued for the next flush.
    } finally {
      flushing = false;
    }
  }

  return {
    track,
    captureError,
    foreground,
    background,
    flush,
    /** Signed in (id) or out (null). Events from before a sign-out are never sent as the next
     * person's. */
    setUser(next: string | null) {
      if (next !== userId) {
        if (userId !== null) {
          events = [];
          save();
        }
        userId = next;
        analytics = null;
      }
    },
    setConsent(consent: { analytics: boolean; crashReports: boolean }) {
      analytics = consent.analytics;
      crashReports = consent.crashReports;
      if (!consent.analytics) events = [];
      if (!consent.crashReports) errors = [];
      save();
    },
    /** Drops everything queued (after "Borrar mis datos de uso"). */
    clear() {
      events = [];
      errors = [];
      save();
    },
    get sessionId() {
      return sessionId;
    },
    get queued() {
      return { events: events.length, errors: errors.length };
    },
  };
}

export type Telemetry = ReturnType<typeof createTelemetry>;
