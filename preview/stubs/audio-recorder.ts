// Preview only: a fake microphone for useVoiceRecorder, so holding, locked and review can be
// seen in a browser. Playback keeps the real expo-audio web player.
import { useEffect, useState } from 'react';

import { voiceWav } from '../fixtures';

// Metro caches resolutions per folder, so every chat module may land here: keep the real API
// and override only the recorder pieces below.
export * from 'expo-audio/build/index';

type FakeState = {
  canRecord: boolean;
  isRecording: boolean;
  durationMillis: number;
  fileSize: number;
  mediaServicesDidReset: boolean;
  metering?: number;
  url: string | null;
};

class FakeRecorder {
  uri: string | null = null;
  isRecording = false;
  private startedAt = 0;
  private stoppedMs = 0;

  async prepareToRecordAsync() {}

  record() {
    this.isRecording = true;
    this.uri = null;
    this.startedAt = Date.now();
  }

  async stop() {
    if (!this.isRecording) return;
    this.stoppedMs = Date.now() - this.startedAt;
    this.isRecording = false;
    this.uri = voiceWav(Math.max(500, this.stoppedMs));
  }

  getStatus(): FakeState {
    const durationMillis = this.isRecording ? Date.now() - this.startedAt : 0;
    const t = durationMillis / 1000;
    return {
      canRecord: true,
      isRecording: this.isRecording,
      durationMillis,
      fileSize: 0,
      mediaServicesDidReset: false,
      metering: -48 + 40 * Math.abs(Math.sin(t * 9.3)) * (0.55 + 0.45 * Math.sin(t * 1.7 + 1)),
      url: this.uri,
    };
  }
}

export function useAudioRecorder(): FakeRecorder {
  const [recorder] = useState(() => new FakeRecorder());
  return recorder;
}

export function useAudioRecorderState(recorder: FakeRecorder, interval = 500): FakeState {
  const [state, setState] = useState(() => recorder.getStatus());
  useEffect(() => {
    const id = setInterval(() => setState(recorder.getStatus()), interval);
    return () => clearInterval(id);
  }, [recorder, interval]);
  return state;
}

const granted = { granted: true, canAskAgain: true, status: 'granted', expires: 'never' } as const;
export const getRecordingPermissionsAsync = async () => granted;
export const requestRecordingPermissionsAsync = async () => granted;
export const setAudioModeAsync = async () => undefined;
