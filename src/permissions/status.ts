// Pure permission-state logic (no native calls) so it can be unit-tested.
import { PERMISSIONS, permissionsFor, type PermissionId, type Platform } from './catalog';

/**
 * - granted: all good
 * - undetermined: never asked; the system dialog can be shown
 * - denied: refused, but the system dialog (or screen) can be shown again
 * - blocked: only the system Settings app can fix it
 */
export type PermissionState = 'granted' | 'undetermined' | 'denied' | 'blocked';
export type Snapshot = Partial<Record<PermissionId, PermissionState>>;
export type Light = 'green' | 'yellow' | 'red';

type RawResponse = { granted: boolean; status: string; canAskAgain: boolean };

export function fromResponse(r: RawResponse): PermissionState {
  if (r.granted) return 'granted';
  if (r.status === 'undetermined') return 'undetermined';
  return r.canAskAgain ? 'denied' : 'blocked';
}

/** Precise location depends on the foreground grant and its accuracy. */
export function preciseState(
  platform: Platform,
  foreground: PermissionState,
  accuracy: string | undefined,
): PermissionState {
  if (foreground !== 'granted') return foreground === 'blocked' ? 'blocked' : 'undetermined';
  const precise = platform === 'ios' ? accuracy === 'full' : accuracy === 'fine';
  if (precise) return 'granted';
  // iOS only lets you turn it on from Settings; Android re-asks with the system dialog.
  return platform === 'ios' ? 'blocked' : 'denied';
}

export function lightFor(id: PermissionId, state: PermissionState | undefined): Light {
  if (state === 'granted') return 'green';
  return PERMISSIONS[id].requirement === 'required' ? 'red' : 'yellow';
}

export const LIGHT_LABEL: Record<Light, string> = {
  green: 'Activado',
  yellow: 'Recomendado',
  red: 'Falta',
};

export function stateLabel(state: PermissionState | undefined): string {
  switch (state) {
    case 'granted':
      return 'Activado';
    case 'blocked':
      return 'Desactivado: se arregla en los Ajustes del teléfono';
    case 'denied':
      return 'Desactivado';
    default:
      return 'Sin configurar';
  }
}

/** Required permissions that are not granted, in onboarding order. */
export function missingRequired(platform: Platform, snapshot: Snapshot): PermissionId[] {
  return permissionsFor(platform)
    .filter((p) => p.requirement === 'required' && snapshot[p.id] !== 'granted')
    .map((p) => p.id);
}

/** Banner text, or null when every required permission is granted. */
export function bannerText(platform: Platform, snapshot: Snapshot): string | null {
  const missing = missingRequired(platform, snapshot);
  if (missing.length === 0) return null;
  return `Tu ubicación no se está compartiendo: falta ${PERMISSIONS[missing[0]].shortName}.`;
}

/** Steps the onboarding still has to show (already granted ones are skipped). */
export function pendingSteps(platform: Platform, snapshot: Snapshot): PermissionId[] {
  return permissionsFor(platform)
    .filter((p) => snapshot[p.id] !== 'granted')
    .map((p) => p.id);
}

/** What "Continuar"/"Arreglar" should do for a given state. */
export function fixAction(state: PermissionState | undefined): 'request' | 'settings' | 'none' {
  if (state === 'granted') return 'none';
  if (state === 'blocked') return 'settings';
  return 'request';
}

/** JSON saved to profiles.permission_status so the circle can show "Ubicación limitada". */
export function toProfileStatus(
  platform: Platform,
  snapshot: Snapshot,
  now: Date = new Date(),
): Record<string, string> {
  const out: Record<string, string> = { platform, checked_at: now.toISOString() };
  for (const p of permissionsFor(platform)) out[p.id] = snapshot[p.id] ?? 'undetermined';
  return out;
}

/** True when the stored JSON differs from the new snapshot (ignores checked_at). */
export function profileStatusChanged(
  previous: Record<string, unknown> | null | undefined,
  next: Record<string, string>,
): boolean {
  if (!previous) return true;
  return Object.keys(next).some((k) => k !== 'checked_at' && previous[k] !== next[k]);
}
