// Voice notes: pure rules shared by the recorder, the player and the tests.

/** Shorter holds are treated as a tap (and the database refuses notes under 0.5 s). */
export const MIN_VOICE_MS = 1000;
/** Ten minutes, the same ceiling the database enforces. */
export const MAX_VOICE_MS = 600_000;
/** The timer turns red for the last 30 seconds. */
export const VOICE_WARN_MS = MAX_VOICE_MS - 30_000;
/** Same cap as photos; ten minutes of AAC at 48 kbps is about 3.6 MB. */
export const MAX_VOICE_BYTES = 5 * 1024 * 1024;
/** Bars stored with each note (the database accepts up to 100). */
export const WAVEFORM_BARS = 48;
/** Sliding this far left while holding cancels the note. */
export const CANCEL_DX = -110;
/** Sliding this far up while holding locks the recording (hands-free). */
export const LOCK_DY = -90;
export const PLAYBACK_RATES = [1, 1.5, 2] as const;
export type PlaybackRate = (typeof PLAYBACK_RATES)[number];

/** "0:07", "1:23", "10:00": a voice note's length, rounded down to the second. */
export function formatVoiceDuration(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

/** Spoken length for screen readers: "7 segundos", "1 minuto y 23 segundos". */
export function spokenVoiceDuration(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  const secs = `${s} ${s === 1 ? 'segundo' : 'segundos'}`;
  if (m === 0) return secs;
  const mins = `${m} ${m === 1 ? 'minuto' : 'minutos'}`;
  return s === 0 ? mins : `${mins} y ${secs}`;
}

/** Storage path for a voice note: <conversation>/<sender>-<time>.m4a (see chat_v2 policies). */
export function voicePath(conversationId: string, senderId: string, now: number): string {
  return `${conversationId}/${senderId}-${now}.m4a`;
}

/**
 * Microphone level in dBFS (about -160 silent, 0 loudest) to 0..100. Speech sits roughly
 * between -50 and -10 dB, so that range fills the bar; anything quieter reads as silence.
 */
export function meterToLevel(db: number | undefined | null): number {
  if (db == null || !Number.isFinite(db)) return 0;
  const floor = -50;
  if (db <= floor) return 0;
  if (db >= 0) return 100;
  return Math.round(((db - floor) / -floor) * 100);
}

/**
 * Squeezes the levels sampled while recording into `bars` values (peak of each slice), scaled
 * so the loudest bar is 100. Short notes are stretched so every note shows a full row of bars.
 */
export function downsampleWaveform(levels: readonly number[], bars = WAVEFORM_BARS): number[] {
  if (levels.length === 0 || bars <= 0) return [];
  const out: number[] = [];
  for (let i = 0; i < bars; i++) {
    const start = Math.floor((i * levels.length) / bars);
    const end = Math.max(start + 1, Math.floor(((i + 1) * levels.length) / bars));
    let peak = 0;
    for (let j = start; j < end && j < levels.length; j++) peak = Math.max(peak, levels[j] ?? 0);
    out.push(peak);
  }
  const max = Math.max(...out);
  if (max <= 0) return out.map(() => 0);
  return out.map((v) => Math.round(Math.min(100, Math.max(0, (v / max) * 100))));
}

/**
 * What the bubble draws: the stored waveform resampled to `bars`, or a gentle fixed pattern
 * for notes without one, so old or broken notes still look like voice notes.
 */
export function displayWaveform(stored: readonly unknown[] | undefined, bars: number): number[] {
  const valid = (stored ?? []).filter(
    (v): v is number => typeof v === 'number' && Number.isFinite(v),
  );
  if (valid.length === 0) {
    return Array.from(
      { length: bars },
      (_, i) => 30 + Math.round(25 * Math.abs(Math.sin(i * 0.9))),
    );
  }
  return Array.from({ length: bars }, (_, i) => {
    const v = valid[Math.min(valid.length - 1, Math.floor((i * valid.length) / bars))] ?? 0;
    return Math.min(100, Math.max(8, v));
  });
}

/** 1× → 1.5× → 2× → 1×. */
export function nextPlaybackRate(rate: number): PlaybackRate {
  const i = PLAYBACK_RATES.indexOf(rate as PlaybackRate);
  return PLAYBACK_RATES[(i + 1) % PLAYBACK_RATES.length] ?? 1;
}

/** Position to start from: a finished (or nearly finished) note restarts from the top. */
export function resumePosition(positionMs: number, durationMs: number): number {
  if (!(durationMs > 0)) return Math.max(0, positionMs);
  if (positionMs >= durationMs - 250) return 0;
  return Math.min(Math.max(0, positionMs), durationMs);
}

/** Fraction of the bar touched → position in milliseconds. */
export function seekPosition(fraction: number, durationMs: number): number {
  if (!(durationMs > 0) || !Number.isFinite(fraction)) return 0;
  return Math.round(Math.min(1, Math.max(0, fraction)) * durationMs);
}

type VoiceLike = {
  id: string;
  kind: string;
  sender_id: string;
  deleted_at?: string | null;
  payload?: { path?: string } | null;
};

/**
 * The voice note to play when `id` ends: the next newer one in the list (newest first), only
 * if it comes right after, without other messages in between, and is from someone else —
 * the same way WhatsApp chains a run of incoming notes.
 */
export function nextVoiceNote<T extends VoiceLike>(
  newestFirst: readonly T[],
  id: string,
  myId: string,
): T | null {
  const visible = newestFirst.filter((m) => !m.deleted_at);
  const i = visible.findIndex((m) => m.id === id);
  if (i <= 0) return null;
  const next = visible[i - 1];
  if (!next || next.kind !== 'audio' || !next.payload?.path || next.sender_id === myId) return null;
  return next;
}

// --- Recorder state machine -------------------------------------------------------------

export type RecorderPhase =
  | 'idle'
  | 'starting' // finger down, waiting for the permission and the microphone
  | 'holding' // recording while the finger stays on the button
  | 'locked' // recording hands-free
  | 'review' // stopped; listen, discard or send
  | 'sending';

export type RecorderState = { phase: RecorderPhase; lockOnReady: boolean };

export type RecorderEvent =
  | { type: 'press' } // finger down on the mic
  | { type: 'pressA11y' } // screen reader: a tap starts a hands-free recording
  | { type: 'ready' } // the microphone started
  | { type: 'fail' } // permission missing or the microphone failed
  | { type: 'move'; dx: number; dy: number }
  | { type: 'release'; elapsedMs: number }
  | { type: 'stop' } // stop button while locked
  | { type: 'send' }
  | { type: 'discard' }
  | { type: 'sent' }
  | { type: 'sendFailed' }
  | { type: 'background' }
  | { type: 'max' } // reached MAX_VOICE_MS
  | { type: 'interrupted' }; // the system took the microphone away

/**
 * What the screen must do after a transition:
 * - start: ask for the microphone and start recording
 * - discardWhenReady: the finger lifted before the microphone started; drop it once it does
 * - lock: the recording continues hands-free (haptic)
 * - cancel: stop and throw the recording away
 * - tooShort: same as cancel, and explain how to record
 * - send: stop and send what was recorded
 * - review: stop and keep the file to listen to
 * - sendReviewed: send the file kept for review
 * - interrupted: stop, throw away, and say the recording was cut
 */
export type RecorderEffect =
  | 'start'
  | 'discardWhenReady'
  | 'lock'
  | 'cancel'
  | 'tooShort'
  | 'send'
  | 'review'
  | 'sendReviewed'
  | 'interrupted'
  | null;

export const initialRecorder: RecorderState = { phase: 'idle', lockOnReady: false };

export function recorderStep(
  state: RecorderState,
  event: RecorderEvent,
): { state: RecorderState; effect: RecorderEffect } {
  const to = (phase: RecorderPhase, effect: RecorderEffect = null, lockOnReady = false) => ({
    state: { phase, lockOnReady },
    effect,
  });
  const stay = { state, effect: null };
  const { phase } = state;

  switch (event.type) {
    case 'press':
      return phase === 'idle' ? to('starting', 'start') : stay;
    case 'pressA11y':
      return phase === 'idle' ? to('starting', 'start', true) : stay;
    case 'ready':
      if (phase === 'starting') return to(state.lockOnReady ? 'locked' : 'holding');
      // Lifted (or backgrounded) while the microphone was starting.
      return phase === 'idle' ? { state, effect: 'discardWhenReady' } : stay;
    case 'fail':
      return phase === 'starting' || phase === 'holding' || phase === 'locked' ? to('idle') : stay;
    case 'move':
      if (phase !== 'holding') return stay;
      if (event.dx <= CANCEL_DX) return to('idle', 'cancel');
      if (event.dy <= LOCK_DY) return to('locked', 'lock');
      return stay;
    case 'release':
      if (phase === 'starting' && !state.lockOnReady) return to('idle', 'tooShort');
      if (phase !== 'holding') return stay;
      return event.elapsedMs < MIN_VOICE_MS ? to('idle', 'tooShort') : to('sending', 'send');
    case 'stop':
      return phase === 'locked' ? to('review', 'review') : stay;
    case 'send':
      if (phase === 'locked') return to('sending', 'send');
      if (phase === 'review') return to('sending', 'sendReviewed');
      return stay;
    case 'discard':
      if (phase === 'locked' || phase === 'holding') return to('idle', 'cancel');
      if (phase === 'review') return to('idle');
      return stay;
    case 'sent':
      return phase === 'sending' ? to('idle') : stay;
    case 'sendFailed':
      return phase === 'sending' ? to('review') : stay;
    case 'background':
      if (phase === 'starting') return to('idle');
      if (phase === 'holding') return to('idle', 'cancel');
      if (phase === 'locked') return to('review', 'review');
      return stay;
    case 'max':
      if (phase === 'holding') return to('sending', 'send');
      if (phase === 'locked') return to('review', 'review');
      return stay;
    case 'interrupted':
      return phase === 'starting' || phase === 'holding' || phase === 'locked'
        ? to('idle', 'interrupted')
        : stay;
  }
}
