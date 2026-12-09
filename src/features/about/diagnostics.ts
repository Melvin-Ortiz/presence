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

export type HealthArea = {
  id: 'connection' | 'permissions' | 'location' | 'app';
  label: string;
  value: string;
  status: 'ok' | 'warn' | 'neutral';
};

const UPLOAD_LATE_MS = 15 * 60_000;

/**
 * The four things that explain most problems, each with a one-word verdict. Required
 * permissions decide the permissions verdict; a late or queued upload flags location.
 */
export function diagnosticHealth(
  i: DiagnosticInfo,
  required: PermissionId[],
  now: Date = new Date(),
): HealthArea[] {
  const granted = i.permissions.filter((p) => p.state === 'granted').length;
  const missing = i.permissions.filter((p) => required.includes(p.id) && p.state !== 'granted');
  const known = i.permissions.some((p) => p.state !== undefined);
  const late = i.lastUpload ? now.getTime() - i.lastUpload.getTime() > UPLOAD_LATE_MS : false;
  return [
    {
      id: 'connection',
      label: 'Conexión',
      value: i.online ? 'En línea' : 'Sin conexión',
      status: i.online ? 'ok' : 'warn',
    },
    {
      id: 'permissions',
      label: 'Permisos',
      value: known ? `${granted} de ${i.permissions.length}` : 'Sin datos',
      status: !known ? 'neutral' : missing.length ? 'warn' : 'ok',
    },
    {
      id: 'location',
      label: 'Ubicación',
      value: i.paused
        ? 'En pausa'
        : i.queued > 0
          ? `${i.queued} en espera`
          : !i.lastUpload
            ? 'Sin envíos'
            : late
              ? 'Atrasada'
              : 'Al día',
      status: i.paused || !i.lastUpload ? 'neutral' : i.queued > 0 || late ? 'warn' : 'ok',
    },
    {
      id: 'app',
      label: 'App',
      value: i.releaseId === '—' ? i.appVersion : `v${i.releaseId}`,
      status: 'ok',
    },
  ];
}
