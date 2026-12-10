// One voice-note player for the whole app, like WhatsApp: starting a note stops the one
// playing, each note remembers where it was paused, and the speed applies to every note.
import {
  createAudioPlayer,
  setAudioModeAsync,
  type AudioPlayer,
  type AudioStatus,
} from 'expo-audio';
import { useSyncExternalStore } from 'react';

import { nextPlaybackRate, resumePosition, seekPosition, type PlaybackRate } from './voice';

export type VoiceSnapshot = {
  /** This note is the one loaded in the player. */
  active: boolean;
  playing: boolean;
  /** Loading the file or waiting for the network. */
  loading: boolean;
  positionMs: number;
  /** Real length once loaded; 0 until then (the bubble falls back to the stored length). */
  durationMs: number;
  failed: boolean;
};

export type VoiceTrack = {
  id: string;
  /** Resolves the URL to play (signed URL for a sent note, file URI for a draft). */
  resolve: () => Promise<string>;
  /** Length known from the message, used before the file loads. */
  durationMs?: number;
};

const IDLE: VoiceSnapshot = {
  active: false,
  playing: false,
  loading: false,
  positionMs: 0,
  durationMs: 0,
  failed: false,
};

let player: AudioPlayer | null = null;
let current: VoiceTrack | null = null;
/** Note whose file is loaded in the player (current may still be resolving its URL). */
let loadedId: string | null = null;
let pendingSeekMs: number | null = null;
let loadToken = 0;
let rate: PlaybackRate = 1;
let next: ((id: string) => VoiceTrack | null) | null = null;
const onFinish = new Set<(id: string) => void>();
const snapshots = new Map<string, VoiceSnapshot>();
const listeners = new Set<() => void>();

function emit() {
  for (const l of listeners) l();
}

function set(id: string, patch: Partial<VoiceSnapshot>) {
  const prev = snapshots.get(id) ?? IDLE;
  const nextSnap = { ...prev, ...patch };
  if (
    prev.active === nextSnap.active &&
    prev.playing === nextSnap.playing &&
    prev.loading === nextSnap.loading &&
    prev.positionMs === nextSnap.positionMs &&
    prev.durationMs === nextSnap.durationMs &&
    prev.failed === nextSnap.failed
  )
    return;
  snapshots.set(id, nextSnap);
  emit();
}

function onStatus(status: AudioStatus) {
  if (!current) return;
  const id = current.id;
  const durationMs = status.duration > 0 ? Math.round(status.duration * 1000) : 0;
  if (status.isLoaded && pendingSeekMs !== null) {
    const target = pendingSeekMs;
    pendingSeekMs = null;
    if (target > 0) void player?.seekTo(target / 1000).catch(() => undefined);
  }
  if (status.didJustFinish) {
    set(id, {
      playing: false,
      loading: false,
      positionMs: 0,
      ...(durationMs ? { durationMs } : {}),
    });
    for (const f of onFinish) f(id);
    const following = next?.(id) ?? null;
    if (following) void play(following);
    return;
  }
  set(id, {
    playing: status.playing,
    loading: !status.isLoaded || (status.isBuffering && status.playing),
    ...(pendingSeekMs === null ? { positionMs: Math.round(status.currentTime * 1000) } : {}),
    ...(durationMs ? { durationMs } : {}),
  });
}

function ensurePlayer(): AudioPlayer {
  if (!player) {
    player = createAudioPlayer(null, { updateInterval: 100 });
    player.addListener('playbackStatusUpdate', onStatus);
  }
  return player;
}

async function playbackMode() {
  // Speaker (not earpiece) and audible in silent mode; other apps' audio pauses meanwhile.
  await setAudioModeAsync({
    playsInSilentMode: true,
    allowsRecording: false,
    shouldPlayInBackground: false,
    interruptionMode: 'doNotMix',
  }).catch(() => undefined);
}

async function play(track: VoiceTrack) {
  markHeard(track.id);
  const p = ensurePlayer();
  const token = ++loadToken;
  if (current && current.id !== track.id) {
    p.pause();
    set(current.id, { active: false, playing: false, loading: false });
  }
  current = track;
  const saved = snapshots.get(track.id);
  const known = saved?.durationMs || track.durationMs || 0;
  pendingSeekMs = resumePosition(saved?.positionMs ?? 0, known);
  set(track.id, { active: true, loading: true, failed: false, positionMs: pendingSeekMs });
  try {
    const uri = await track.resolve();
    if (token !== loadToken) return;
    await playbackMode();
    if (token !== loadToken) return;
    p.replace({ uri });
    loadedId = track.id;
    p.setPlaybackRate(rate);
    p.play();
  } catch {
    if (token !== loadToken) return;
    pendingSeekMs = null;
    set(track.id, { loading: false, playing: false, failed: true });
    current = null;
  }
}

/** Play, pause or resume a note. */
export function toggleVoice(track: VoiceTrack) {
  const snap = snapshots.get(track.id);
  markHeard(track.id);
  if (current?.id === track.id && loadedId === track.id && player && snap?.active && !snap.failed) {
    if (snap.playing || snap.loading) {
      loadToken++;
      player.pause();
      set(track.id, { playing: false, loading: false });
      return;
    }
    const known = snap.durationMs || track.durationMs || 0;
    const from = resumePosition(snap.positionMs, known);
    // Always seek: after the end the player sits at the last frame.
    void player.seekTo(from / 1000).catch(() => undefined);
    void playbackMode().then(() => player?.play());
    set(track.id, { playing: true, positionMs: from });
    return;
  }
  void play(track);
}

/** Jump to a point of the note (fraction 0..1 of its length). Works paused or playing. */
export function seekVoice(id: string, fraction: number, fallbackDurationMs: number) {
  const snap = snapshots.get(id) ?? IDLE;
  const positionMs = seekPosition(fraction, snap.durationMs || fallbackDurationMs);
  if (current?.id === id && player && snap.active) {
    if (pendingSeekMs !== null || loadedId !== id) pendingSeekMs = positionMs;
    else void player.seekTo(positionMs / 1000).catch(() => undefined);
  }
  set(id, { positionMs });
}

/** Changes the speed of every note; returns the new one. */
export function cycleVoiceRate(): PlaybackRate {
  rate = nextPlaybackRate(rate);
  player?.setPlaybackRate(rate);
  emit();
  return rate;
}

export function voiceRate(): PlaybackRate {
  return rate;
}

/** Pause whatever is playing (leaving the chat, going to the background, recording). */
export function pauseVoice() {
  loadToken++;
  if (!current) return;
  player?.pause();
  set(current.id, { playing: false, loading: false });
}

/** Forget a note (deleted message or discarded draft). */
export function forgetVoice(id: string) {
  if (current?.id === id) {
    pauseVoice();
    current = null;
    loadedId = null;
  }
  snapshots.delete(id);
  emit();
}

/** Which note plays after one ends; the open chat sets it and clears it on leave. */
export function setVoiceQueue(resolver: ((id: string) => VoiceTrack | null) | null) {
  next = resolver;
}

/** Called when any note finishes (marks it as heard, for instance). */
export function onVoiceFinished(f: (id: string) => void): () => void {
  onFinish.add(f);
  return () => onFinish.delete(f);
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useVoiceSnapshot(id: string): VoiceSnapshot {
  return useSyncExternalStore(
    subscribe,
    () => snapshots.get(id) ?? IDLE,
    () => IDLE,
  );
}

export function useVoiceRate(): PlaybackRate {
  return useSyncExternalStore(subscribe, voiceRate, voiceRate);
}

// --- Heard notes ---------------------------------------------------------------------
// Incoming notes show a dot until played, like WhatsApp's mic colour. Kept per phone.
const HEARD_KEY = 'presence.voice-heard.v1';
const HEARD_MAX = 400;

function heardStorage(): Pick<Storage, 'getItem' | 'setItem'> | null {
  return typeof localStorage === 'undefined' ? null : localStorage;
}

let heard: string[] | null = null;

function heardList(): string[] {
  if (heard) return heard;
  try {
    const raw = JSON.parse(heardStorage()?.getItem(HEARD_KEY) ?? '[]') as unknown;
    heard = Array.isArray(raw) ? raw.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    heard = [];
  }
  return heard;
}

export function markHeard(id: string) {
  const list = heardList();
  if (list.includes(id)) return;
  heard = [id, ...list].slice(0, HEARD_MAX);
  try {
    heardStorage()?.setItem(HEARD_KEY, JSON.stringify(heard));
  } catch {
    // Storage full or unavailable: the dot just comes back next launch.
  }
  emit();
}

export function useVoiceHeard(id: string): boolean {
  return useSyncExternalStore(
    subscribe,
    () => heardList().includes(id),
    () => true,
  );
}
