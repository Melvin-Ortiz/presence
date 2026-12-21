// New installers (APK, IPA). An over-the-air update only reaches phones with the same app version
// (runtimeVersion = appVersion), so a version with native changes needs a new installer. Presence
// is not in a store yet, so nobody would tell those phones: the app reads the public list of
// installers (site/downloads.json, rebuilt after every Release) and offers the new version.
// Android downloads the APK inside the app. iOS cannot install an app from inside another one:
// the IPA is signed again with the person's Apple ID from a computer (Sideloadly), so the notice
// only opens the iPhone part of the Instalar page.
import * as Updates from 'expo-updates';
import Constants from 'expo-constants';
import { useQuery } from '@tanstack/react-query';
import { useCallback, useState } from 'react';
import { Platform } from 'react-native';

import { SITE_URL } from './site';

export const DOWNLOADS_URL = new URL('downloads.json', SITE_URL).href;
/** The iPhone steps of the Instalar page (Sideloadly, from a computer). */
export const IPHONE_INSTALL_URL = new URL('instalar/#iphone', SITE_URL).href;
export const APK_CHECK_EVERY_MS = 6 * 60 * 60 * 1000;
const DISMISSED_KEY = 'presence.apk-dismissed.v1';

export type NewApk = { version: string; url: string; size: number | null };

/** Compares dotted versions ("2.10.0" > "2.9.1"). Missing parts count as 0. */
export function compareVersions(a: string, b: string): number {
  const pa = a.split('.').map((n) => Number.parseInt(n, 10) || 0);
  const pb = b.split('.').map((n) => Number.parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d !== 0) return d < 0 ? -1 : 1;
  }
  return 0;
}

/**
 * The APK offered by downloads.json when it is newer than the installed version. Only a file on
 * our own site counts: the app never opens a download link that points anywhere else.
 */
export function newerApk(installed: string | null, downloads: unknown): NewApk | null {
  if (!installed || typeof downloads !== 'object' || downloads === null) return null;
  const d = downloads as { version?: unknown; apk?: { url?: unknown; size?: unknown } | null };
  if (typeof d.version !== 'string' || typeof d.apk?.url !== 'string') return null;
  if (!/^\d+(\.\d+){1,3}$/.test(d.version)) return null;
  let url: URL;
  try {
    url = new URL(d.apk.url);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' || url.host !== new URL(SITE_URL).host) return null;
  if (!url.pathname.toLowerCase().endsWith('.apk')) return null;
  if (compareVersions(d.version, installed) <= 0) return null;
  return {
    version: d.version,
    url: url.href,
    size: typeof d.apk.size === 'number' && d.apk.size > 0 ? d.apk.size : null,
  };
}

/**
 * iPhone: the version of the IPA in downloads.json when it is newer than the installed one. The
 * file itself is not opened on the phone (it is installed from a computer), so `url` is the
 * iPhone part of the Instalar page. Only an IPA on our own site counts.
 */
export function newerIpa(installed: string | null, downloads: unknown): NewApk | null {
  if (!installed || typeof downloads !== 'object' || downloads === null) return null;
  const d = downloads as { version?: unknown; ipa?: { url?: unknown; size?: unknown } | null };
  if (typeof d.version !== 'string' || typeof d.ipa?.url !== 'string') return null;
  if (!/^\d+(\.\d+){1,3}$/.test(d.version)) return null;
  let url: URL;
  try {
    url = new URL(d.ipa.url);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' || url.host !== new URL(SITE_URL).host) return null;
  if (!url.pathname.toLowerCase().endsWith('.ipa')) return null;
  if (compareVersions(d.version, installed) <= 0) return null;
  return {
    version: d.version,
    url: IPHONE_INSTALL_URL,
    size: typeof d.ipa.size === 'number' && d.ipa.size > 0 ? d.ipa.size : null,
  };
}

/** "76 MB", for the download button. */
export function formatSize(bytes: number | null): string | null {
  if (!bytes) return null;
  return `${Math.max(1, Math.round(bytes / 1_000_000))} MB`;
}

/** Version of the installed APK (the native build), not of the last over-the-air update. */
export function installedVersion(): string | null {
  return Updates.runtimeVersion ?? Constants.expoConfig?.version ?? null;
}

type KeyValue = Pick<Storage, 'getItem' | 'setItem'>;
function store(): KeyValue | null {
  return typeof localStorage === 'undefined' ? null : localStorage;
}

export function isDismissed(version: string, s = store()): boolean {
  return s?.getItem(DISMISSED_KEY) === version;
}

export function dismiss(version: string, s = store()): void {
  s?.setItem(DISMISSED_KEY, version);
}

/** Reads the public list of installers; null when offline or the site is down (no error noise). */
export async function fetchNewApk(
  installed = installedVersion(),
  os: string = Platform.OS,
): Promise<NewApk | null> {
  try {
    const res = await fetch(DOWNLOADS_URL, { headers: { 'Cache-Control': 'no-cache' } });
    if (!res.ok) return null;
    const list: unknown = await res.json();
    return os === 'ios' ? newerIpa(installed, list) : newerApk(installed, list);
  } catch {
    return null;
  }
}

/**
 * Android and iPhone. Looks for a newer installer at launch and on return to the foreground, at most every
 * six hours (one shared query for the notice and About). `hidden` is true once the person closed
 * the notice for that version; About still offers it.
 */
export function useNewApk(): { apk: NewApk | null; hidden: boolean; close: () => void } {
  const { data } = useQuery({
    queryKey: ['new-apk'],
    queryFn: () => fetchNewApk(),
    enabled: Platform.OS === 'android' || Platform.OS === 'ios',
    staleTime: APK_CHECK_EVERY_MS,
    refetchOnWindowFocus: true,
    retry: false,
  });
  const apk = data ?? null;
  const [closed, setClosed] = useState<string | null>(null);
  const close = useCallback(() => {
    if (!apk) return;
    dismiss(apk.version);
    setClosed(apk.version);
  }, [apk]);
  const hidden = !!apk && (closed === apk.version || isDismissed(apk.version));
  return { apk, hidden, close };
}
