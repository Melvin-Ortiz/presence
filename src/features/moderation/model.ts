// Moderation rules shown in the app. The database holds the same lists
// (supabase/migrations/20261214000000_social_moderation.sql).
import type { IconName } from '@/ui/components';

export type ReportReason =
  'harassment' | 'spam' | 'sexual' | 'minors' | 'hate' | 'impersonation' | 'other';

export const REPORT_REASONS: readonly {
  value: ReportReason;
  label: string;
  hint: string;
  icon: IconName;
}[] = [
  {
    value: 'harassment',
    label: 'Acoso',
    hint: 'Insultos, amenazas o intimidación',
    icon: 'hand-left-outline',
  },
  {
    value: 'spam',
    label: 'Spam',
    hint: 'Publicidad, cadenas o engaños',
    icon: 'mail-unread-outline',
  },
  {
    value: 'sexual',
    label: 'Contenido sexual',
    hint: 'Sin consentimiento o explícito',
    icon: 'eye-off-outline',
  },
  {
    value: 'minors',
    label: 'Riesgo para menores',
    hint: 'Un menor en peligro',
    icon: 'warning-outline',
  },
  { value: 'hate', label: 'Odio', hint: 'Ataques por quién es alguien', icon: 'megaphone-outline' },
  {
    value: 'impersonation',
    label: 'Suplantación',
    hint: 'Se hace pasar por otra persona',
    icon: 'person-circle-outline',
  },
  {
    value: 'other',
    label: 'Otro motivo',
    hint: 'Cuéntanos qué pasa',
    icon: 'ellipsis-horizontal-circle-outline',
  },
];

export const REPORT_COMMENT_MAX = 500;
export const APPEAL_MIN = 10;
export const APPEAL_MAX = 1000;
/** Days to appeal an action. */
export const APPEAL_DAYS = 30;

export function reasonLabel(r: string): string {
  return REPORT_REASONS.find((x) => x.value === r)?.label ?? 'Otro motivo';
}

/** "other" needs a few words so the team knows what to look at. */
export function reportError(reason: ReportReason | null, comment: string): string | null {
  if (!reason) return 'Elige un motivo.';
  const c = comment.trim();
  if (c.length > REPORT_COMMENT_MAX) return `Máximo ${REPORT_COMMENT_MAX} caracteres.`;
  if (reason === 'other' && c.length < 5) return 'Cuéntanos qué pasa.';
  return null;
}

export function appealError(body: string): string | null {
  const b = body.trim();
  if (b.length < APPEAL_MIN) return 'Explica un poco más.';
  if (b.length > APPEAL_MAX) return `Máximo ${APPEAL_MAX} caracteres.`;
  return null;
}

export type ModAction = 'warn' | 'mute' | 'suspend' | 'ban' | 'remove_content';

export const ACTION_LABELS: Record<ModAction, string> = {
  warn: 'Advertencia',
  mute: 'Silencio',
  suspend: 'Suspensión',
  ban: 'Suspensión permanente',
  remove_content: 'Mensaje eliminado',
};

export function actionLabel(a: string): string {
  return ACTION_LABELS[a as ModAction] ?? 'Aviso';
}

const fmt = (d: Date) =>
  d.toLocaleDateString('es', { day: 'numeric', month: 'short', year: 'numeric' });

/** Short line for how long an action lasts. */
export function actionDuration(
  action: string,
  endsAt: string | null,
  now = new Date(),
): string | null {
  if (action === 'ban') return 'Sin fecha de fin';
  if (!endsAt) return null;
  const end = new Date(endsAt);
  if (end <= now) return 'Ya terminó';
  return `Hasta el ${fmt(end)}`;
}

export type Restriction = { muted_until: string | null; suspended_until: string | null };

/** What my account can do right now, for banners and the composer. */
export function restrictionState(
  r: Restriction | null | undefined,
  now = new Date(),
): { level: 'none' | 'muted' | 'suspended'; until: string | null } {
  const live = (v: string | null | undefined) => !!v && (v === 'infinity' || new Date(v) > now);
  if (r && live(r.suspended_until)) return { level: 'suspended', until: r.suspended_until };
  if (r && live(r.muted_until)) return { level: 'muted', until: r.muted_until };
  return { level: 'none', until: null };
}

export function restrictionText(state: ReturnType<typeof restrictionState>): string | null {
  if (state.level === 'none') return null;
  const when =
    state.until === 'infinity' || !state.until
      ? 'sin fecha de fin'
      : `hasta el ${fmt(new Date(state.until))}`;
  return state.level === 'suspended'
    ? `Cuenta suspendida ${when}.`
    : `No puedes escribir por privado ${when}.`;
}

export type ReportStatus = 'new' | 'in_review' | 'resolved';

export function reportStatusLabel(status: string, resolution: string | null): string {
  if (status === 'new') return 'Recibido';
  if (status === 'in_review') return 'En revisión';
  if (resolution === 'action_taken') return 'Tomamos medidas';
  if (resolution === 'duplicate') return 'Ya lo revisamos';
  return 'Sin infracción';
}

export const QUEUE_TABS = [
  { value: 'new', label: 'Nuevos' },
  { value: 'in_review', label: 'Revisión' },
  { value: 'resolved', label: 'Cerrados' },
  { value: 'appeals', label: 'Apelaciones' },
] as const;

export type QueueTab = (typeof QUEUE_TABS)[number]['value'];

/** Preset lengths for mutes and suspensions, in days. */
export const DURATION_OPTIONS = [
  { value: 1, label: '1 día' },
  { value: 7, label: '7 días' },
  { value: 30, label: '30 días' },
] as const;
