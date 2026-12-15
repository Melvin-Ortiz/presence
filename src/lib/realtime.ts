// Realtime helpers shared by the chat and the map.
import type { RealtimeChannel } from '@supabase/supabase-js';
import { AppState } from 'react-native';

import { track } from './telemetry';

// In the background Android suspends the network and the socket drops on its own: that is not a
// failure, so drops are only measured while the app is in front for the whole outage.
let lastBackgroundAt = 0;
AppState.addEventListener('change', (state) => {
  if (state !== 'active') lastBackgroundAt = Date.now();
});

/** True when a drop that started at `since` happened entirely with the app in front. */
export function measurableDrop(since: number, background: number, active: boolean): boolean {
  return active && background < since;
}

/**
 * Subscribes and calls `onRecover` every time the channel joins again after a drop (weak
 * signal, app back from the background). Events sent while it was down are lost, so the
 * screen refetches instead of showing stale data. `onJoin` runs on every join.
 */
export function subscribeWithRecovery(
  channel: RealtimeChannel,
  onRecover: () => void,
  onJoin?: () => void,
  onDrop?: () => void,
): RealtimeChannel {
  let joined = false;
  let downSince: number | null = null;
  const label = channelLabel(channel.topic);
  return channel.subscribe((status) => {
    if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
      onDrop?.();
      if (status === 'CLOSED') return;
      if (downSince === null) {
        downSince = Date.now();
        if (AppState.currentState === 'active')
          track('realtime_status', { channel: label, status });
      }
      return;
    }
    if (status !== 'SUBSCRIBED') return;
    if (joined) onRecover();
    if (downSince !== null) {
      if (measurableDrop(downSince, lastBackgroundAt, AppState.currentState === 'active')) {
        track('realtime_status', {
          channel: label,
          status: 'RECOVERED',
          down_ms: Date.now() - downSince,
        });
      }
      downSince = null;
    }
    joined = true;
    onJoin?.();
  });
}

/** "realtime:chat-3f2a…" → "chat": the kind of channel, never its ids. */
export function channelLabel(topic: string | undefined): string {
  const name = (topic ?? '').replace(/^realtime:/, '').split(/[^a-z]/i)[0] ?? '';
  return name.slice(0, 20).toLowerCase() || 'other';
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
