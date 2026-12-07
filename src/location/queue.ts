// Offline queue for locations. Lives in expo-sqlite's localStorage so the headless task can use it.
import { QUEUE_LIMIT } from './config';
import { newerThan, type RawLocation } from './batch';

export type KeyValue = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

const QUEUE_KEY = 'presence.location_queue.v1';
const LAST_SENT_KEY = 'presence.location_last_sent.v1';

function read(storage: KeyValue): RawLocation[] {
  try {
    const parsed = JSON.parse(storage.getItem(QUEUE_KEY) ?? '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return []; // corrupted entry: start over rather than block uploads forever
  }
}

export function lastSentAt(storage: KeyValue): number {
  return Number(storage.getItem(LAST_SENT_KEY) ?? 0) || 0;
}

/** Adds a batch; keeps only locations newer than the last upload, capped to QUEUE_LIMIT. */
export function enqueue(storage: KeyValue, batch: readonly RawLocation[]): RawLocation[] {
  const merged = newerThan([...read(storage), ...batch], lastSentAt(storage)).slice(-QUEUE_LIMIT);
  storage.setItem(QUEUE_KEY, JSON.stringify(merged));
  return merged;
}

export function pending(storage: KeyValue): RawLocation[] {
  return read(storage);
}

/**
 * Sends everything queued. On success the queue is cleared and the newest timestamp remembered,
 * so an older point is never re-sent later. On failure the queue stays for the next try.
 */
export async function flush(
  storage: KeyValue,
  send: (locations: RawLocation[]) => Promise<void>,
): Promise<'sent' | 'empty' | 'failed'> {
  const queued = newerThan(read(storage), lastSentAt(storage));
  if (queued.length === 0) {
    storage.removeItem(QUEUE_KEY);
    return 'empty';
  }
  try {
    await send(queued);
  } catch {
    return 'failed';
  }
  storage.setItem(LAST_SENT_KEY, String(queued[queued.length - 1].timestamp));
  // Keep anything that arrived while sending.
  const rest = newerThan(read(storage), queued[queued.length - 1].timestamp);
  storage.setItem(QUEUE_KEY, JSON.stringify(rest));
  return 'sent';
}

export function clearQueue(storage: KeyValue): void {
  storage.removeItem(QUEUE_KEY);
  storage.removeItem(LAST_SENT_KEY);
}
