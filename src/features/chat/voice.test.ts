import {
  CANCEL_DX,
  LOCK_DY,
  MAX_VOICE_MS,
  MIN_VOICE_MS,
  displayWaveform,
  downsampleWaveform,
  formatVoiceDuration,
  initialRecorder,
  meterToLevel,
  nextPlaybackRate,
  nextVoiceNote,
  recorderStep,
  resumePosition,
  seekPosition,
  spokenVoiceDuration,
  voicePath,
  type RecorderEvent,
  type RecorderState,
} from './voice';

describe('formatVoiceDuration', () => {
  it('shows minutes and two-digit seconds, rounded down', () => {
    expect(formatVoiceDuration(0)).toBe('0:00');
    expect(formatVoiceDuration(7999)).toBe('0:07');
    expect(formatVoiceDuration(83_000)).toBe('1:23');
    expect(formatVoiceDuration(600_000)).toBe('10:00');
    expect(formatVoiceDuration(-5)).toBe('0:00');
  });
});

describe('spokenVoiceDuration', () => {
  it('reads naturally', () => {
    expect(spokenVoiceDuration(1000)).toBe('1 segundo');
    expect(spokenVoiceDuration(7400)).toBe('7 segundos');
    expect(spokenVoiceDuration(60_000)).toBe('1 minuto');
    expect(spokenVoiceDuration(83_000)).toBe('1 minuto y 23 segundos');
    expect(spokenVoiceDuration(121_000)).toBe('2 minutos y 1 segundo');
  });
});

describe('voicePath', () => {
  it('matches the storage policy layout', () => {
    expect(voicePath('conv', 'me', 42)).toBe('conv/me-42.m4a');
  });
});

describe('meterToLevel', () => {
  it('maps speech range to 0..100 and clamps', () => {
    expect(meterToLevel(undefined)).toBe(0);
    expect(meterToLevel(Number.NaN)).toBe(0);
    expect(meterToLevel(-160)).toBe(0);
    expect(meterToLevel(-50)).toBe(0);
    expect(meterToLevel(-25)).toBe(50);
    expect(meterToLevel(0)).toBe(100);
    expect(meterToLevel(3)).toBe(100);
  });
});

describe('downsampleWaveform', () => {
  it('returns nothing for no samples', () => {
    expect(downsampleWaveform([])).toEqual([]);
  });
  it('keeps the peak of each slice and normalizes to 100', () => {
    expect(downsampleWaveform([10, 20, 5, 40], 2)).toEqual([50, 100]);
  });
  it('stretches short recordings to the requested bars', () => {
    const out = downsampleWaveform([10, 50], 4);
    expect(out).toHaveLength(4);
    expect(out).toEqual([20, 20, 100, 100]);
  });
  it('keeps silence silent', () => {
    expect(downsampleWaveform([0, 0, 0], 3)).toEqual([0, 0, 0]);
  });
  it('fits the database limits for long notes', () => {
    const levels = Array.from({ length: 6000 }, (_, i) => i % 101);
    const out = downsampleWaveform(levels);
    expect(out).toHaveLength(48);
    expect(out.every((v) => Number.isInteger(v) && v >= 0 && v <= 100)).toBe(true);
  });
});

describe('displayWaveform', () => {
  it('draws a fallback pattern when there is no waveform', () => {
    const bars = displayWaveform(undefined, 30);
    expect(bars).toHaveLength(30);
    expect(bars.every((v) => v >= 30 && v <= 55)).toBe(true);
  });
  it('resamples and keeps a minimum height so silence is visible', () => {
    expect(displayWaveform([0, 100], 4)).toEqual([8, 8, 100, 100]);
    expect(displayWaveform(['x', 50], 2)).toEqual([50, 50]);
  });
});

describe('playback helpers', () => {
  it('cycles 1 → 1.5 → 2 → 1', () => {
    expect(nextPlaybackRate(1)).toBe(1.5);
    expect(nextPlaybackRate(1.5)).toBe(2);
    expect(nextPlaybackRate(2)).toBe(1);
    expect(nextPlaybackRate(3)).toBe(1);
  });
  it('restarts finished notes and clamps positions', () => {
    expect(resumePosition(5000, 5000)).toBe(0);
    expect(resumePosition(4900, 5000)).toBe(0);
    expect(resumePosition(2000, 5000)).toBe(2000);
    expect(resumePosition(-1, 5000)).toBe(0);
    expect(resumePosition(300, 0)).toBe(300);
  });
  it('turns a touch on the bar into a position', () => {
    expect(seekPosition(0.5, 10_000)).toBe(5000);
    expect(seekPosition(-1, 10_000)).toBe(0);
    expect(seekPosition(2, 10_000)).toBe(10_000);
    expect(seekPosition(0.5, 0)).toBe(0);
  });
});

describe('nextVoiceNote', () => {
  const note = (id: string, sender = 'them', extra = {}) => ({
    id,
    kind: 'audio',
    sender_id: sender,
    deleted_at: null as string | null,
    payload: { path: `c/${sender}-${id}.m4a` },
    ...extra,
  });
  it('chains consecutive incoming notes, newest first list', () => {
    const list = [note('c'), note('b'), note('a')];
    expect(nextVoiceNote(list, 'a', 'me')?.id).toBe('b');
    expect(nextVoiceNote(list, 'b', 'me')?.id).toBe('c');
    expect(nextVoiceNote(list, 'c', 'me')).toBeNull();
  });
  it('stops at text messages and at my own notes', () => {
    const text = { id: 't', kind: 'text', sender_id: 'them', deleted_at: null, payload: null };
    expect(nextVoiceNote([note('b'), text, note('a')], 'a', 'me')).toBeNull();
    expect(nextVoiceNote([note('b', 'me'), note('a')], 'a', 'me')).toBeNull();
  });
  it('skips deleted messages and unknown ids', () => {
    const list = [note('c'), note('b', 'them', { deleted_at: 'x' }), note('a')];
    expect(nextVoiceNote(list, 'a', 'me')?.id).toBe('c');
    expect(nextVoiceNote(list, 'zzz', 'me')).toBeNull();
  });
});

describe('recorderStep', () => {
  const run = (events: RecorderEvent[], from: RecorderState = initialRecorder) => {
    let state = from;
    const effects: (string | null)[] = [];
    for (const e of events) {
      const r = recorderStep(state, e);
      state = r.state;
      effects.push(r.effect);
    }
    return { phase: state.phase, effects };
  };
  const press: RecorderEvent = { type: 'press' };
  const ready: RecorderEvent = { type: 'ready' };

  it('hold, release: sends', () => {
    const r = run([press, ready, { type: 'release', elapsedMs: 3000 }, { type: 'sent' }]);
    expect(r.effects).toEqual(['start', null, 'send', null]);
    expect(r.phase).toBe('idle');
  });

  it('a quick tap is discarded with a hint', () => {
    expect(run([press, ready, { type: 'release', elapsedMs: MIN_VOICE_MS - 1 }])).toEqual({
      phase: 'idle',
      effects: ['start', null, 'tooShort'],
    });
  });

  it('lifting before the microphone starts drops the recording once it does', () => {
    expect(run([press, { type: 'release', elapsedMs: 50 }, ready])).toEqual({
      phase: 'idle',
      effects: ['start', 'tooShort', 'discardWhenReady'],
    });
  });

  it('slide left cancels; small moves do nothing', () => {
    const r = run([
      press,
      ready,
      { type: 'move', dx: CANCEL_DX + 1, dy: 0 },
      { type: 'move', dx: CANCEL_DX, dy: 0 },
      { type: 'release', elapsedMs: 5000 },
    ]);
    expect(r.effects).toEqual(['start', null, null, 'cancel', null]);
    expect(r.phase).toBe('idle');
  });

  it('slide up locks; releasing then keeps recording until stop or send', () => {
    const locked = run([
      press,
      ready,
      { type: 'move', dx: 0, dy: LOCK_DY },
      { type: 'release', elapsedMs: 5000 },
    ]);
    expect(locked).toEqual({ phase: 'locked', effects: ['start', null, 'lock', null] });

    const s = { phase: 'locked' as const, lockOnReady: false };
    expect(run([{ type: 'send' }], s).effects).toEqual(['send']);
    expect(run([{ type: 'stop' }], s)).toEqual({ phase: 'review', effects: ['review'] });
    expect(run([{ type: 'discard' }], s)).toEqual({ phase: 'idle', effects: ['cancel'] });
  });

  it('review: send the kept file, or discard it', () => {
    const s = { phase: 'review' as const, lockOnReady: false };
    expect(run([{ type: 'send' }, { type: 'sent' }], s)).toEqual({
      phase: 'idle',
      effects: ['sendReviewed', null],
    });
    expect(run([{ type: 'discard' }], s)).toEqual({ phase: 'idle', effects: [null] });
  });

  it('a failed upload goes back to review so nothing is lost', () => {
    const r = run([press, ready, { type: 'release', elapsedMs: 4000 }, { type: 'sendFailed' }]);
    expect(r.phase).toBe('review');
  });

  it('leaving the app cancels a hold but keeps a locked recording for review', () => {
    expect(run([press, ready, { type: 'background' }]).effects.at(-1)).toBe('cancel');
    const s = { phase: 'locked' as const, lockOnReady: false };
    expect(run([{ type: 'background' }], s)).toEqual({ phase: 'review', effects: ['review'] });
    expect(run([press, { type: 'background' }, ready])).toEqual({
      phase: 'idle',
      effects: ['start', null, 'discardWhenReady'],
    });
  });

  it('the ten-minute limit sends a hold and stops a locked recording', () => {
    expect(run([press, ready, { type: 'max' }]).effects.at(-1)).toBe('send');
    const s = { phase: 'locked' as const, lockOnReady: false };
    expect(run([{ type: 'max' }], s).phase).toBe('review');
    expect(MAX_VOICE_MS).toBe(600_000);
  });

  it('screen reader: a tap starts hands-free', () => {
    const r = run([{ type: 'pressA11y' }, { type: 'release', elapsedMs: 10 }, ready]);
    expect(r).toEqual({ phase: 'locked', effects: ['start', null, null] });
  });

  it('permission or microphone failures return to idle', () => {
    expect(run([press, { type: 'fail' }]).phase).toBe('idle');
    expect(run([press, ready, { type: 'interrupted' }]).effects.at(-1)).toBe('interrupted');
  });

  it('ignores events that do not apply', () => {
    const s = { phase: 'sending' as const, lockOnReady: false };
    for (const e of [press, ready, { type: 'stop' }, { type: 'discard' }] as RecorderEvent[]) {
      expect(recorderStep(s, e)).toEqual({ state: s, effect: null });
    }
    expect(recorderStep(initialRecorder, { type: 'move', dx: -500, dy: -500 }).effect).toBeNull();
  });
});
