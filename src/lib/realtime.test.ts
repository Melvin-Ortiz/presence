import type { RealtimeChannel } from '@supabase/supabase-js';

import { debounce, subscribeWithRecovery } from './realtime';

function fakeChannel() {
  let cb: ((status: string) => void) | null = null;
  const channel = {
    subscribe: (fn: (status: string) => void) => {
      cb = fn;
      return channel;
    },
  };
  return { channel: channel as unknown as RealtimeChannel, emit: (s: string) => cb?.(s) };
}

describe('subscribeWithRecovery', () => {
  it('recovers only on a re-join, and runs onJoin every time', () => {
    const { channel, emit } = fakeChannel();
    const recover = jest.fn();
    const join = jest.fn();
    subscribeWithRecovery(channel, recover, join);
    emit('SUBSCRIBED');
    expect(recover).not.toHaveBeenCalled();
    emit('CHANNEL_ERROR');
    emit('SUBSCRIBED');
    expect(recover).toHaveBeenCalledTimes(1);
    expect(join).toHaveBeenCalledTimes(2);
  });
});

describe('debounce', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('runs once after a burst', () => {
    const fn = jest.fn();
    const d = debounce(fn, 500);
    d();
    d();
    jest.advanceTimersByTime(400);
    d();
    jest.advanceTimersByTime(499);
    expect(fn).not.toHaveBeenCalled();
    jest.advanceTimersByTime(1);
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('can be cancelled', () => {
    const fn = jest.fn();
    const d = debounce(fn, 100);
    d();
    d.cancel();
    jest.advanceTimersByTime(200);
    expect(fn).not.toHaveBeenCalled();
  });
});
