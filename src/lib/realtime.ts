// Realtime helpers shared by the chat and the map.
import type { RealtimeChannel } from '@supabase/supabase-js';

/**
 * Subscribes and calls `onRecover` every time the channel joins again after a drop (weak
 * signal, app back from the background). Events sent while it was down are lost, so the
 * screen refetches instead of showing stale data. `onJoin` runs on every join.
 */
export function subscribeWithRecovery(
  channel: RealtimeChannel,
  onRecover: () => void,
  onJoin?: () => void,
): RealtimeChannel {
  let joined = false;
  return channel.subscribe((status) => {
    if (status !== 'SUBSCRIBED') return;
    if (joined) onRecover();
    joined = true;
    onJoin?.();
  });
}

/**
 * Collapses bursts of calls into one, `ms` after the last call. A busy chat would otherwise
 * refetch the whole conversation list once per message.
 */
export function debounce(fn: () => void, ms: number): (() => void) & { cancel: () => void } {
  let timer: ReturnType<typeof setTimeout> | null = null;
  const run = () => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      timer = null;
      fn();
    }, ms);
  };
  run.cancel = () => {
    if (timer) clearTimeout(timer);
    timer = null;
  };
  return run;
}
