// Runs the microphone for the hold-to-record flow. The rules (which event leads where) are in
// `recorderStep`; this controller performs each step's effect and publishes a snapshot.
import {
  getRecordingPermissionsAsync,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  type AudioRecorder,
  type RecordingStatus,
} from 'expo-audio';
import { Alert, Linking } from 'react-native';

import { toUserMessage } from '@/lib/errors';
import { haptics } from '@/ui/haptics';

import {
  downsampleWaveform,
  initialRecorder,
  MAX_VOICE_MS,
  meterToLevel,
  MIN_VOICE_MS,
  recorderStep,
  VOICE_WARN_MS,
  type RecorderEffect,
  type RecorderEvent,
  type RecorderPhase,
  type RecorderState,
} from './voice';
import { forgetVoice, pauseVoice } from './voice-player';

export type VoiceNote = { uri: string; durationMs: number; waveform: number[] };

export type RecorderSnapshot = {
  phase: RecorderPhase;
  review: VoiceNote | null;
  hint: string | null;
  /** Latest levels (0..100) for the live waveform. */
  levels: readonly number[];
};

const HINT_HOLD = 'Mantén pulsado para grabar.';
const HINT_MS = 2600;
const LIVE_LEVELS = 40;

export function draftId(note: VoiceNote): string {
  return `draft:${note.uri}`;
}

async function playbackMode() {
  // Recording mode routes iOS audio to the earpiece; switch back so notes play on the speaker.
  await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true }).catch(
    () => undefined,
  );
}

export class VoiceRecorderController {
  private state: RecorderState = initialRecorder;
  private snap: RecorderSnapshot = { phase: 'idle', review: null, hint: null, levels: [] };
  private listeners = new Set<() => void>();
  private recorder: AudioRecorder | null = null;
  private recording = false;
  private startedAt: number | null = null;
  private startJob: Promise<void> = Promise.resolve();
  private levels: number[] = [];
  private warned = false;
  private hintTimer: ReturnType<typeof setTimeout> | null = null;
  private onSend: (note: VoiceNote) => Promise<void> = async () => undefined;
  private onError: (message: string | null) => void = () => undefined;

  subscribe = (l: () => void) => {
    this.listeners.add(l);
    return () => {
      this.listeners.delete(l);
    };
  };

  getSnapshot = () => this.snap;

  attach = (recorder: AudioRecorder) => {
    this.recorder = recorder;
  };

  setHandlers = (
    onSend: (note: VoiceNote) => Promise<void>,
    onError: (message: string | null) => void,
  ) => {
    this.onSend = onSend;
    this.onError = onError;
  };

  /** Milliseconds since the microphone actually started (0 before). */
  elapsedSinceStart = () => (this.startedAt ? Date.now() - this.startedAt : 0);

  /** The system took the microphone (call, another app, iOS media reset). */
  onStatus = (status: RecordingStatus) => {
    if (status.hasError || status.mediaServicesDidReset) this.dispatch({ type: 'interrupted' });
  };

  /** Called about every 100 ms while recording with the recorder's live state. */
  tick = (durationMs: number, metering: number | undefined) => {
    if (!this.recording) return;
    this.levels.push(meterToLevel(metering));
    this.publish({ levels: this.levels.slice(-LIVE_LEVELS) });
    if (durationMs >= VOICE_WARN_MS && !this.warned) {
      this.warned = true;
      haptics.warning();
    }
    if (durationMs >= MAX_VOICE_MS) this.dispatch({ type: 'max' });
  };

  showHint = (text: string) => {
    if (this.hintTimer) clearTimeout(this.hintTimer);
    this.publish({ hint: text });
    this.hintTimer = setTimeout(() => this.publish({ hint: null }), HINT_MS);
  };

  dispatch = (event: RecorderEvent) => {
    const before = this.state;
    const { state, effect } = recorderStep(before, event);
    this.state = state;
    // Leaving review without sending throws the kept file away.
    if (before.phase === 'review' && state.phase === 'idle') this.keepReview(null);
    // Nothing to review (empty or too-short recording): back to idle.
    if (state.phase === 'review' && !this.snap.review && effect !== 'review') {
      this.state = initialRecorder;
    }
    if (this.state.phase !== this.snap.phase) this.publish({ phase: this.state.phase });
    this.run(effect);
  };

  /** Leaving the chat: drop whatever is being recorded or kept for review. */
  dispose = () => {
    if (this.hintTimer) clearTimeout(this.hintTimer);
    if (this.recording) {
      this.recording = false;
      this.recorder?.stop().catch(() => undefined);
      void playbackMode();
    }
    this.keepReview(null);
    this.state = initialRecorder;
    this.snap = { phase: 'idle', review: null, hint: null, levels: [] };
  };

  private publish(patch: Partial<RecorderSnapshot>) {
    this.snap = { ...this.snap, ...patch };
    for (const l of this.listeners) l();
  }

  private keepReview(note: VoiceNote | null) {
    const old = this.snap.review;
    if (old && old.uri !== note?.uri) forgetVoice(draftId(old));
    if (old !== note) this.publish({ review: note });
  }

  private run(effect: RecorderEffect) {
    switch (effect) {
      case 'start':
        this.startJob = this.start();
        return;
      case 'discardWhenReady':
        void this.discard();
        return;
      case 'lock':
        haptics.impact();
        return;
      case 'cancel':
        haptics.warning();
        void this.discard();
        return;
      case 'tooShort':
        void this.discard();
        this.showHint(HINT_HOLD);
        return;
      case 'interrupted':
        void this.discard();
        this.onError('Se interrumpió la grabación.');
        return;
      case 'send':
        void this.finish().then((note) => {
          if (note) void this.send(note);
          else this.dispatch({ type: 'sendFailed' });
        });
        return;
      case 'review':
        void this.finish().then((note) => {
          if (note) this.keepReview(note);
          else this.dispatch({ type: 'discard' });
        });
        return;
      case 'sendReviewed': {
        const note = this.snap.review;
        if (note) {
          forgetVoice(draftId(note));
          void this.send(note);
        } else this.dispatch({ type: 'sendFailed' });
        return;
      }
      case null:
        return;
    }
  }

  private async start() {
    pauseVoice();
    this.onError(null);
    const recorder = this.recorder;
    if (!recorder) {
      this.dispatch({ type: 'fail' });
      return;
    }
    try {
      let perm = await getRecordingPermissionsAsync();
      if (!perm.granted) {
        this.dispatch({ type: 'fail' });
        if (perm.canAskAgain) {
          perm = await requestRecordingPermissionsAsync();
          if (perm.granted) this.showHint('Listo. Mantén pulsado para grabar.');
        } else {
          Alert.alert(
            'Permite el micrófono',
            'Para grabar notas de voz, activa el micrófono de Presence en los ajustes del teléfono.',
            [
              { text: 'Ahora no', style: 'cancel' },
              { text: 'Abrir ajustes', onPress: () => void Linking.openSettings() },
            ],
          );
        }
        return;
      }
      await setAudioModeAsync({
        allowsRecording: true,
        playsInSilentMode: true,
        shouldPlayInBackground: false,
        interruptionMode: 'doNotMix',
      });
      await recorder.prepareToRecordAsync();
      recorder.record();
      this.recording = true;
      this.startedAt = Date.now();
      this.levels = [];
      this.warned = false;
      this.publish({ levels: [] });
      haptics.impact();
      this.dispatch({ type: 'ready' });
    } catch {
      this.recording = false;
      this.startedAt = null;
      await playbackMode();
      this.dispatch({ type: 'fail' });
      this.onError('No se pudo usar el micrófono. Prueba de nuevo.');
    }
  }

  /** Stops the microphone and returns what was recorded, or null when nothing usable. */
  private async finish(): Promise<VoiceNote | null> {
    await this.startJob;
    const recorder = this.recorder;
    if (!this.recording || !recorder) return null;
    const status = recorder.getStatus();
    const elapsed = this.elapsedSinceStart();
    const durationMs = Math.min(MAX_VOICE_MS, status.durationMillis || elapsed);
    this.recording = false;
    this.startedAt = null;
    try {
      await recorder.stop();
    } catch {
      // Already stopped by the system; the file may still be usable.
    }
    await playbackMode();
    const uri = recorder.uri ?? status.url;
    if (!uri) {
      this.onError('La grabación quedó vacía. Prueba de nuevo.');
      return null;
    }
    if (durationMs < MIN_VOICE_MS) {
      this.showHint(HINT_HOLD);
      return null;
    }
    return { uri, durationMs, waveform: downsampleWaveform(this.levels) };
  }

  private async discard() {
    await this.startJob;
    if (!this.recording) return;
    this.recording = false;
    this.startedAt = null;
    await this.recorder?.stop().catch(() => undefined);
    await playbackMode();
  }

  private async send(note: VoiceNote) {
    try {
      await this.onSend(note);
      this.keepReview(null);
      this.dispatch({ type: 'sent' });
    } catch (e) {
      // Keep the file so nothing is lost; the user can send it again.
      this.keepReview(note);
      this.dispatch({ type: 'sendFailed' });
      this.onError(toUserMessage(e));
    }
  }
}
