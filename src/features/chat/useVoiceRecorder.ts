import {
  AudioQuality,
  IOSOutputFormat,
  useAudioRecorder,
  useAudioRecorderState,
  type RecordingOptions,
} from 'expo-audio';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import { VoiceRecorderController, type VoiceNote } from './voice-recorder';

export type { VoiceNote } from './voice-recorder';

/** Mono AAC at 48 kbps: clear speech, and ten minutes stay under 3.6 MB. */
const VOICE_OPTIONS: RecordingOptions = {
  extension: '.m4a',
  sampleRate: 44100,
  numberOfChannels: 1,
  bitRate: 48000,
  isMeteringEnabled: true,
  android: { outputFormat: 'mpeg4', audioEncoder: 'aac' },
  ios: { outputFormat: IOSOutputFormat.MPEG4AAC, audioQuality: AudioQuality.HIGH },
  web: { mimeType: 'audio/webm', bitsPerSecond: 48000 },
};

/**
 * Hold-to-record like WhatsApp: hold to record, release to send, slide left to cancel, slide
 * up to lock (hands-free), stop to listen before sending.
 */
export function useVoiceRecorder({
  onSend,
  onError,
}: {
  onSend: (note: VoiceNote) => Promise<void>;
  onError: (message: string | null) => void;
}) {
  const [ctrl] = useState(() => new VoiceRecorderController());
  const recorder = useAudioRecorder(VOICE_OPTIONS, ctrl.onStatus);
  const live = useAudioRecorderState(recorder, 100);
  const snap = useSyncExternalStore(ctrl.subscribe, ctrl.getSnapshot, ctrl.getSnapshot);

  useEffect(() => ctrl.attach(recorder), [ctrl, recorder]);
  useEffect(() => ctrl.setHandlers(onSend, onError), [ctrl, onSend, onError]);
  useEffect(() => ctrl.tick(live.durationMillis, live.metering), [ctrl, live]);

  // Leaving the app: a hold is cancelled, a locked recording is kept for review.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'background') ctrl.dispatch({ type: 'background' });
    });
    return () => sub.remove();
  }, [ctrl]);

  // Leaving the chat drops whatever is being recorded.
  useEffect(() => () => ctrl.dispose(), [ctrl]);

  const recordingNow = snap.phase === 'holding' || snap.phase === 'locked';
  return {
    ...snap,
    elapsedMs: recordingNow ? live.durationMillis : (snap.review?.durationMs ?? 0),
    dispatch: ctrl.dispatch,
    elapsedSinceStart: ctrl.elapsedSinceStart,
  };
}

export type VoiceRecorderApi = ReturnType<typeof useVoiceRecorder>;
