// supabase-js uses fetch without a time limit: on a weak signal a request can hang and leave
// a spinner forever. Every request gets a deadline; photo uploads get more time.

export const REQUEST_TIMEOUT_MS = 20_000;
export const UPLOAD_TIMEOUT_MS = 90_000;

export function timeoutFor(url: string, method: string | undefined): number {
  const upload = url.includes('/storage/v1/object') && (method ?? 'GET').toUpperCase() !== 'GET';
  return upload ? UPLOAD_TIMEOUT_MS : REQUEST_TIMEOUT_MS;
}

export function withTimeout(base: typeof fetch): typeof fetch {
  return (input, init) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    const controller = new AbortController();
    const outer = init?.signal;
    if (outer?.aborted) controller.abort();
    const onAbort = () => controller.abort();
    outer?.addEventListener('abort', onAbort);
    let timedOut = false;
    const timer = setTimeout(
      () => {
        timedOut = true;
        controller.abort();
      },
      timeoutFor(url, init?.method),
    );
    return base(input, { ...init, signal: controller.signal })
      .catch((e: unknown) => {
        // A readable error for toUserMessage and the retry policy (src/lib/network.ts).
        if (timedOut) throw new Error('Request timed out');
        throw e;
      })
      .finally(() => {
        clearTimeout(timer);
        outer?.removeEventListener('abort', onAbort);
      });
  };
}
