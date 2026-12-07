import { REQUEST_TIMEOUT_MS, timeoutFor, UPLOAD_TIMEOUT_MS, withTimeout } from './fetch-timeout';

describe('fetch with timeout', () => {
  afterEach(() => jest.useRealTimers());

  it('gives photo uploads more time than other requests', () => {
    const base = 'https://x.supabase.co';
    expect(timeoutFor(`${base}/storage/v1/object/chat-media/c/u-1.jpg`, 'POST')).toBe(
      UPLOAD_TIMEOUT_MS,
    );
    expect(timeoutFor(`${base}/storage/v1/object/sign/chat-media/a`, undefined)).toBe(
      REQUEST_TIMEOUT_MS,
    );
    expect(timeoutFor(`${base}/rest/v1/messages`, 'POST')).toBe(REQUEST_TIMEOUT_MS);
  });

  it('passes responses through', async () => {
    const base = jest.fn().mockResolvedValue('ok');
    await expect(withTimeout(base as unknown as typeof fetch)('https://a/rest/v1/x')).resolves.toBe(
      'ok',
    );
  });

  it('aborts a hung request with a readable error', async () => {
    jest.useFakeTimers();
    const base = jest.fn(
      (_input: unknown, init?: RequestInit) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => reject(new Error('Aborted')));
        }),
    );
    const pending = withTimeout(base as unknown as typeof fetch)('https://a/rest/v1/x');
    jest.advanceTimersByTime(REQUEST_TIMEOUT_MS);
    await expect(pending).rejects.toThrow('Request timed out');
  });

  it('keeps the caller abort reason when the caller cancels', async () => {
    const outer = new AbortController();
    const base = jest.fn(
      (_input: unknown, init?: RequestInit) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => reject(new Error('Aborted')));
        }),
    );
    const pending = withTimeout(base as unknown as typeof fetch)('https://a/rest/v1/x', {
      signal: outer.signal,
    });
    outer.abort();
    await expect(pending).rejects.toThrow('Aborted');
  });
});
