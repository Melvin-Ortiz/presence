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
  { id: 'map', label: 'Mapa y ubicación', short: 'Mapa', icon: 'map-outline' },
  { id: 'chat', label: 'Chats', short: 'Chats', icon: 'chatbubbles-outline' },
  { id: 'notifications', label: 'Avisos', short: 'Avisos', icon: 'notifications-outline' },
  { id: 'account', label: 'Cuenta', short: 'Cuenta', icon: 'person-circle-outline' },
  { id: 'idea', label: 'Sugerencia', short: 'Una idea', icon: 'bulb-outline' },
  { id: 'other', label: 'Otro', short: 'Otro', icon: 'ellipsis-horizontal-circle-outline' },
] as const;
export type ReportCategory = (typeof REPORT_CATEGORIES)[number]['id'];

export const REPORT_FREQUENCIES = [
  { id: 'always', label: 'Siempre' },
  { id: 'sometimes', label: 'A veces' },
  { id: 'once', label: 'Una vez' },
] as const;
export type ReportFrequency = (typeof REPORT_FREQUENCIES)[number]['id'];

/** What the field asks, per category, so people describe what helps fix it. */
export const REPORT_PROMPTS: Record<ReportCategory, string> = {
  map: '¿Quién no aparece o se ve mal, y desde cuándo?',
  chat: '¿Qué intentabas enviar o ver?',
  notifications: '¿Qué aviso esperabas y no llegó?',
  account: '¿Qué intentabas cambiar?',
  idea: '¿Qué te gustaría que hiciera Presence?',
  other: 'Cuéntanos qué pasó.',
};

/** Text of a report; frequency only for problems, diagnostics only when the person ticks it. */
export function buildProblemReport(
  category: ReportCategory,
  description: string,
  diagnostics: string | null,
  frequency: ReportFrequency | null = null,
): string {
  const label = REPORT_CATEGORIES.find((c) => c.id === category)?.label ?? 'Otro';
  const head = category === 'idea' ? 'Sugerencia para Presence' : `Problema en Presence · ${label}`;
  const parts = [head, '', description.trim()];
  const freq = REPORT_FREQUENCIES.find((f) => f.id === frequency)?.label;
  if (freq && category !== 'idea') parts.push('', `Frecuencia: ${freq}`);
  if (diagnostics) parts.push('', '———', diagnostics);
  return parts.join('\n');
}
