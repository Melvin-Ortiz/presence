// Pure texts for the settings screen (docs/10, "Rediseño de ajustes"). Tested.
import { AUTO_SAVER_BELOW, modeOptions } from '@/location/modes';
import { PERMISSIONS } from '@/permissions/catalog';
import type { Platform } from '@/permissions/catalog';
import { missingRequired, pendingSteps, type Snapshot } from '@/permissions/status';

export type Tone = 'ok' | 'warn' | 'neutral';

/** One-line summary of the real permission snapshot; never positive before it is read. */
export function permissionSummary(
  platform: Platform,
  snapshot: Snapshot | undefined,
): { label: string; tone: Tone } {
  if (!snapshot) return { label: 'Comprobando permisos…', tone: 'neutral' };
  const missing = missingRequired(platform, snapshot);
  if (missing.length > 0) {
    return { label: `Falta: ${PERMISSIONS[missing[0]].shortName}`, tone: 'warn' };
  }
  if (pendingSteps(platform, snapshot).length > 0) {
    return { label: 'Hay permisos recomendados pendientes', tone: 'neutral' };
  }
  return { label: 'Todos los permisos están concedidos', tone: 'ok' };
}

function every(ms: number): string {
  return ms >= 60_000 ? `${Math.round(ms / 60_000)} min` : `${Math.round(ms / 1000)} s`;
}

/** Built from the real task options, so the text can't drift from the behavior. */
export function saverDescription(): string {
  const saver = modeOptions('saver', false).timeInterval;
  const normal = modeOptions('normal', false).timeInterval;
  const pct = Math.round(AUTO_SAVER_BELOW * 100);
  return `Actualiza cada ${every(saver)} en vez de cada ${every(normal)}. Se activa solo si la batería baja del ${pct} % y no estás cargando.`;
}
