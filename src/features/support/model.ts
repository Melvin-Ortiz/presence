// Support tickets: what the app sends and how it shows them (docs/SOPORTE.md).
import {
  REPORT_CATEGORIES,
  type DiagnosticInfo,
  type ReportCategory,
} from '@/features/about/diagnostics';

export type TicketStatus = 'open' | 'waiting' | 'resolved' | 'closed';
export type TicketPriority = 'urgent' | 'high' | 'normal' | 'low';
export type SlaState = 'ok' | 'soon' | 'breached' | 'done';

export type Ticket = {
  id: string;
  number: number;
  category: ReportCategory;
  priority: TicketPriority;
  status: TicketStatus;
  subject: string;
  created_at: string;
  first_response_due: string;
  first_response_at: string | null;
  last_activity_at: string;
};

export type TicketMessage = {
  id: string;
  author: 'user' | 'staff';
  body: string;
  created_at: string;
};

/** Mirrors private.support_priority and the SLA hours in the migration. */
export const CATEGORY_PRIORITY: Record<ReportCategory, TicketPriority> = {
  map: 'high',
  account: 'high',
  chat: 'normal',
  notifications: 'normal',
  other: 'normal',
  idea: 'low',
};
export const FIRST_RESPONSE_HOURS: Record<TicketPriority, number> = {
  urgent: 4,
  high: 24,
  normal: 48,
  low: 168,
};

export function hoursText(h: number): string {
  return h < 48 ? `${h} horas` : `${Math.round(h / 24)} días`;
}

/** The promise shown before and after sending, per category. */
export function responsePromise(category: ReportCategory): string {
  return `Respuesta en menos de ${hoursText(FIRST_RESPONSE_HOURS[CATEGORY_PRIORITY[category]])}`;
}

export const STATUS_LABEL: Record<TicketStatus, string> = {
  open: 'Recibida',
  waiting: 'Respondida',
  resolved: 'Resuelta',
  closed: 'Cerrada',
};

export const PRIORITY_LABEL: Record<TicketPriority, string> = {
  urgent: 'Urgente',
  high: 'Alta',
  normal: 'Normal',
  low: 'Baja',
};

export const SLA_LABEL: Record<SlaState, string> = {
  ok: 'A tiempo',
  soon: 'Vence pronto',
  breached: 'Vencida',
  done: 'Terminada',
};

export function categoryLabel(category: string): string {
  return REPORT_CATEGORIES.find((c) => c.id === category)?.label ?? 'Otro';
}

export function ticketNumber(n: number): string {
  return `#${n}`;
}

/** The person's own view: has the team answered since they last wrote? */
export function needsMyAttention(t: Pick<Ticket, 'status'>): boolean {
  return t.status === 'waiting';
}

/**
 * The device details attached to a ticket: the same as the Diagnóstico screen, as a small
 * object. Never coordinates, messages, names, e-mail or codes (the server keeps a fixed list
 * of keys too).
 */
export function deviceFromDiagnostics(i: DiagnosticInfo, locale: string | null) {
  return {
    app_version: i.appVersion,
    release: i.releaseId,
    build: i.build,
    runtime: i.runtime,
    channel: i.channel,
    update_id: i.updateId,
    platform: i.platform,
    os_version: i.osVersion,
    device: i.device,
    online: i.online,
    permissions: Object.fromEntries(
      i.permissions.map((p) => [p.id, p.state ?? 'unknown'] as const),
    ),
    paused: i.paused,
    sharing_mode: i.sharingMode,
    queued: i.queued,
    last_upload: i.lastUpload ? i.lastUpload.toISOString() : null,
    locale,
  };
}

export function supportErrorMessage(error: unknown): string | null {
  const message = String((error as { message?: unknown })?.message ?? '');
  if (message.includes('rate_limited')) return 'Ya enviaste varias hoy. Prueba mañana.';
  if (message.includes('ticket_closed')) return 'Esta consulta está cerrada. Abre una nueva.';
  if (message.includes('invalid_message')) return 'Escribe entre 10 y 2000 caracteres.';
  return null;
}

/** Steps of a ticket as the person sees them, in order. */
export const PROGRESS_STEPS = ['Recibida', 'Respondida', 'Resuelta'] as const;

/** Index in PROGRESS_STEPS of the step a ticket is on. */
export function progressIndex(status: TicketStatus): number {
  return { open: 0, waiting: 1, resolved: 2, closed: 2 }[status];
}
