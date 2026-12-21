// Downloads a newer APK inside the app and opens Android's installer, the way apps outside the
// Play Store update themselves. The file goes to the cache (the system may clear it) and is
// handed to the installer through the file-system module's FileProvider. The person still
// confirms the install in Android's own screen; the first time, Android asks to allow installs
// from Presence (REQUEST_INSTALL_PACKAGES, app.config.ts). Anything that fails falls back to the
// browser download, so the button always does something.
import { File, Paths } from 'expo-file-system';
import { getContentUriAsync } from 'expo-file-system/legacy';
import * as IntentLauncher from 'expo-intent-launcher';
import { useSyncExternalStore } from 'react';
import { Linking } from 'react-native';

import type { NewApk } from './apk-updates';

const FLAG_GRANT_READ_URI_PERMISSION = 0x1;
export const APK_MIME = 'application/vnd.android.package-archive';

export type InstallState =
  | { phase: 'idle' }
  | { phase: 'downloading'; version: string; percent: number | null }
  | { phase: 'opening'; version: string };

/** 0–100, or null while the size is unknown (no Content-Length and no size in the list). */
export function percentOf(written: number, total: number, expected: number | null): number | null {
  const size = total > 0 ? total : (expected ?? 0);
  if (size <= 0) return null;
  return Math.min(100, Math.max(0, Math.floor((written / size) * 100)));
}

/** A finished download is used only when it has the size the list announced. */
export function sizeMatches(actual: number | null, expected: number | null): boolean {
  return expected == null || actual === expected;
}

let state: InstallState = { phase: 'idle' };
const listeners = new Set<() => void>();
function set(next: InstallState) {
  state = next;
  listeners.forEach((l) => l());
}

export function useApkInstall(): InstallState {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
  );
}

/** Downloads `apk` and opens the installer. One download at a time; a second tap is ignored. */
export async function installApk(apk: NewApk): Promise<void> {
  if (state.phase !== 'idle') return;
  set({ phase: 'downloading', version: apk.version, percent: 0 });
  try {
    const dest = new File(Paths.cache, `Presence-v${apk.version}.apk`);
    if (dest.exists) dest.delete();
    const task = File.createDownloadTask(apk.url, dest, {
      onProgress: ({ bytesWritten, totalBytes }) =>
        set({
          phase: 'downloading',
          version: apk.version,
          percent: percentOf(bytesWritten, totalBytes, apk.size),
        }),
    });
    const file = await task.downloadAsync();
    if (!file || !sizeMatches(file.size, apk.size)) throw new Error('incomplete download');
    set({ phase: 'opening', version: apk.version });
    const uri = await getContentUriAsync(file.uri);
    await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
      data: uri,
      type: APK_MIME,
      flags: FLAG_GRANT_READ_URI_PERMISSION,
    });
  } catch {
    await Linking.openURL(apk.url).catch(() => undefined);
  } finally {
    set({ phase: 'idle' });
  }
}
