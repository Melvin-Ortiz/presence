// Diagnostic report for support. Built locally and shared only when the person asks.
// Never includes coordinates, messages, member names, invite codes, e-mail, tokens or ids.
import type { PermissionId } from '@/permissions/catalog';
import type { PermissionState } from '@/permissions/status';

export type DiagnosticInfo = {
  appVersion: string;
  releaseId: string;
  build: string | null;
  runtime: string | null;
  channel: string | null;
  /** First 8 characters of the running update id; null when running the installed bundle. */
  updateId: string | null;
  platform: string;
  osVersion: string;
  device: string | null;
  online: boolean;
  permissions: { id: PermissionId; label: string; state: PermissionState | undefined }[];
  lastUpload: Date | null;
  queued: number;
  paused: boolean;
  sharingMode: string | null;
  generatedAt: Date;
};

const STATE: Record<PermissionState, string> = {
  granted: 'activado',
  denied: 'desactivado',
  blocked: 'bloqueado',
  undetermined: 'sin configurar',
};

function iso(d: Date): string {
  return d.toISOString().replace(/\.\d{3}Z$/, 'Z');
}

export function permissionStateText(state: PermissionState | undefined): string {
  return state ? STATE[state] : 'sin datos';
}

export function buildReport(i: DiagnosticInfo): string {
  const lines = [
    'Presence · informe de diagnóstico',
    `Generado: ${iso(i.generatedAt)}`,
    '',
    `Versión: ${i.appVersion} (novedades ${i.releaseId})`,
    `Compilación: ${i.build ?? '—'} · runtime ${i.runtime ?? '—'} · canal ${i.channel ?? '—'}`,
    `Actualización: ${i.updateId ? `OTA ${i.updateId}` : 'versión instalada'}`,
    `Sistema: ${i.platform} ${i.osVersion}${i.device ? ` · ${i.device}` : ''}`,
    `Conexión: ${i.online ? 'en línea' : 'sin conexión'}`,
    '',
    'Permisos:',
    ...i.permissions.map((p) => `- ${p.label}: ${permissionStateText(p.state)}`),
    '',
    `Ubicación: ${i.paused ? 'en pausa' : 'compartiendo'}${i.sharingMode ? ` · modo ${i.sharingMode}` : ''}`,
    `Última subida: ${i.lastUpload ? iso(i.lastUpload) : 'ninguna en este teléfono'}`,
    `Puntos en cola: ${i.queued}`,
  ];
  return lines.join('\n');
}

export const REPORT_CATEGORIES = [
  { id: 'map', label: 'Mapa y ubicación' },
  { id: 'chat', label: 'Chats' },
  { id: 'notifications', label: 'Avisos' },
  { id: 'account', label: 'Cuenta' },
  { id: 'other', label: 'Otro' },
] as const;
export type ReportCategory = (typeof REPORT_CATEGORIES)[number]['id'];

/** Text of a problem report; the diagnostic block only when the person ticks it. */
export function buildProblemReport(
  category: ReportCategory,
  description: string,
  diagnostics: string | null,
): string {
  const label = REPORT_CATEGORIES.find((c) => c.id === category)?.label ?? 'Otro';
  const parts = [`Problema en Presence · ${label}`, '', description.trim()];
  if (diagnostics) parts.push('', '———', diagnostics);
  return parts.join('\n');
}
