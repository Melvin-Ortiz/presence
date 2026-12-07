import { QUEUE_LIMIT } from './config';
import type { RawLocation } from './batch';
import { clearQueue, enqueue, flush, lastSentAt, pending, type KeyValue } from './queue';

function memory(): KeyValue {
  const m = new Map<string, string>();
  return {
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => void m.set(k, v),
    removeItem: (k) => void m.delete(k),
  };
}
const loc = (timestamp: number): RawLocation => ({
  timestamp,
  coords: { latitude: 1, longitude: 2, accuracy: 5, speed: null, heading: null },
});

describe('offline queue', () => {
  it('keeps locations while offline and sends them in order once online', async () => {
    const s = memory();
    enqueue(s, [loc(2), loc(1)]);
    expect(await flush(s, () => Promise.reject(new Error('offline')))).toBe('failed');
    enqueue(s, [loc(3)]);
    const sent: number[][] = [];
    expect(await flush(s, async (l) => void sent.push(l.map((x) => x.timestamp)))).toBe('sent');
    expect(sent).toEqual([[1, 2, 3]]);
    expect(pending(s)).toEqual([]);
    expect(lastSentAt(s)).toBe(3);
  });

  it('never re-queues a location older than the last one sent', async () => {
    const s = memory();
    enqueue(s, [loc(10)]);
    await flush(s, async () => {});
    enqueue(s, [loc(5), loc(10), loc(11)]);
    expect(pending(s).map((l) => l.timestamp)).toEqual([11]);
  });

  it('caps the queue, dropping the oldest', () => {
    const s = memory();
    const many = Array.from({ length: QUEUE_LIMIT + 20 }, (_, i) => loc(i + 1));
    const kept = enqueue(s, many);
    expect(kept).toHaveLength(QUEUE_LIMIT);
    expect(kept[0].timestamp).toBe(21);
  });

  it('reports an empty queue and survives corrupted storage', async () => {
    const s = memory();
    expect(await flush(s, async () => {})).toBe('empty');
    s.setItem('presence.location_queue.v1', '{not json');
    expect(pending(s)).toEqual([]);
    enqueue(s, [loc(1)]);
    clearQueue(s);
    expect(pending(s)).toEqual([]);
    expect(lastSentAt(s)).toBe(0);
  });
});
