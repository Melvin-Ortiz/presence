// Gathers the diagnostic info on the phone (see diagnostics.ts for what is never included).
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Updates from 'expo-updates';
import { Platform } from 'react-native';

import { LATEST_RELEASE } from '@/lib/changelog';
import { chosenMode } from '@/location/modes';
import { isPaused } from '@/location/pause';
import { lastSentAt } from '@/location/queue';
import { cachedPause, pendingCount } from '@/location/upload';
import { permissionsFor, PERMISSIONS } from '@/permissions/catalog';
import type { Snapshot } from '@/permissions/status';
import { currentPlatform } from '@/permissions/system';

import type { DiagnosticInfo } from './diagnostics';

/** Reads everything the diagnostic report shows. Never coordinates, names, messages or codes. */
export function collectDiagnostics(
  online: boolean,
  snapshot: Snapshot | undefined,
): DiagnosticInfo {
  const cfg = Constants.expoConfig;
  const last = lastSentAt(localStorage);
  return {
    appVersion: cfg?.version ?? '—',
    releaseId: LATEST_RELEASE?.id ?? '—',
    build:
      Platform.OS === 'android'
        ? String(cfg?.android?.versionCode ?? '—')
        : (cfg?.ios?.buildNumber ?? '—'),
    runtime: Updates.runtimeVersion ?? null,
    channel: Updates.channel ?? null,
    updateId: Updates.isEmbeddedLaunch ? null : (Updates.updateId?.slice(0, 8) ?? null),
    platform: Platform.OS === 'ios' ? 'iOS' : 'Android',
    osVersion: Device.osVersion ?? String(Platform.Version),
    device: [Device.manufacturer, Device.modelName].filter(Boolean).join(' ') || null,
    online,
    permissions: permissionsFor(currentPlatform).map((p) => ({
      id: p.id,
      label: PERMISSIONS[p.id].label,
      state: snapshot?.[p.id],
    })),
    lastUpload: last > 0 ? new Date(last) : null,
    queued: pendingCount(),
    paused: isPaused(cachedPause()),
    sharingMode: chosenMode() === 'saver' ? 'ahorro' : 'normal',
    generatedAt: new Date(),
  };
}
