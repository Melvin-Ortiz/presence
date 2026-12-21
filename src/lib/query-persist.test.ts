import { forgetQueryCache, restoreQueryCache, trim } from './query-persist';
import { queryClient } from './query';

jest.mock('./query', () => {
  const { QueryClient } = jest.requireActual('@tanstack/react-query');
  return { queryClient: new QueryClient() };
});

const store = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
};

function saved(userId: string, at: number) {
  const state = {
    mutations: [],
    queries: [
      {
        queryKey: ['circles'],
        queryHash: '["circles"]',
        state: {
          data: [{ id: 'c1' }],
          dataUpdateCount: 1,
          dataUpdatedAt: at,
          error: null,
          errorUpdateCount: 0,
          errorUpdatedAt: 0,
          fetchFailureCount: 0,
          fetchFailureReason: null,
          fetchMeta: null,
          isInvalidated: false,
          status: 'success',
          fetchStatus: 'idle',
        },
      },
    ],
  };
  store.set('presence.query_cache.v1', JSON.stringify({ userId, at, state }));
}

beforeEach(() => {
  store.clear();
  queryClient.clear();
});

describe('offline copy of the queries', () => {
  it('brings back the circles of the same account', () => {
    saved('u1', Date.now());
    expect(restoreQueryCache('u1')).toBe(true);
    expect(queryClient.getQueryData(['circles'])).toEqual([{ id: 'c1' }]);
  });

  it('never shows one account the copy of another and drops it', () => {
    saved('u1', Date.now());
    expect(restoreQueryCache('u2')).toBe(false);
    expect(queryClient.getQueryData(['circles'])).toBeUndefined();
    expect(store.size).toBe(0);
  });

  it('drops a copy older than two weeks', () => {
    saved('u1', Date.now() - 15 * 24 * 3600 * 1000);
    expect(restoreQueryCache('u1')).toBe(false);
  });

  it('keeps the newest 100 messages per chat', () => {
    const messages = Array.from({ length: 150 }, (_, i) => ({ id: String(i) }));
    const out = trim({
      mutations: [],
      queries: [{ queryKey: ['messages', 'x'], queryHash: 'h', state: { data: messages } }],
    } as never);
    expect((out.queries[0].state.data as unknown[]).length).toBe(100);
    expect((out.queries[0].state.data as { id: string }[])[0].id).toBe('0');
  });

  it('forgets the copy on sign-out', () => {
    saved('u1', Date.now());
    forgetQueryCache();
    expect(store.size).toBe(0);
  });
});
