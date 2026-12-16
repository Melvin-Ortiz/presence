import type { RealtimeChannel } from '@supabase/supabase-js';
import { AppState } from 'react-native';

import { channelLabel, debounce, measurableDrop, subscribeWithRecovery } from './realtime';
import { track } from './telemetry';

jest.mock('./telemetry', () => ({ track: jest.fn() }));

// The app is in front unless a test says otherwise.
Object.defineProperty(AppState, 'currentState', { value: 'active', configurable: true });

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

  it('tells about every drop so the screen can fall back to polling', () => {
    const { channel, emit } = fakeChannel();
    const drop = jest.fn();
    subscribeWithRecovery(channel, jest.fn(), undefined, drop);
    emit('SUBSCRIBED');
    emit('TIMED_OUT');
    emit('CLOSED');
    expect(drop).toHaveBeenCalledTimes(2);
  });

  it('reports a drop once and the time it took to come back', () => {
    (track as jest.Mock).mockClear();
    const { channel, emit } = fakeChannel();
    subscribeWithRecovery(channel, jest.fn());
    emit('SUBSCRIBED');
    emit('CHANNEL_ERROR');
    emit('TIMED_OUT');
    emit('SUBSCRIBED');
    const calls = (track as jest.Mock).mock.calls;
    expect(calls.map((c) => c[1].status)).toEqual(['CHANNEL_ERROR', 'RECOVERED']);
    expect(typeof calls[1][1].down_ms).toBe('number');
  });

  it('labels channels by kind, never by id', () => {
    expect(channelLabel('realtime:chat-3f2a')).toBe('chat');
    expect(channelLabel(undefined)).toBe('other');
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

describe('measurableDrop', () => {
  it('counts only outages that happened with the app in front', () => {
    expect(measurableDrop(1000, 0, true)).toBe(true);
    expect(measurableDrop(1000, 1500, true)).toBe(false); // went to the background meanwhile
    expect(measurableDrop(1000, 0, false)).toBe(false); // recovered in the background
  });
});
