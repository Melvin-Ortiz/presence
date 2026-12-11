// Labels and arithmetic for the dashboard, kept pure for tests.
import type { FunnelStep, Metrics } from './api';

export const FUNNEL_LABELS: Record<FunnelStep, string> = {
  signup: 'Crean cuenta',
  profile: 'Completan perfil',
  circle: 'Están en un círculo',
  location: 'Comparten ubicación',
  invite: 'Invitan',
  message: 'Escriben',
};

/** Share of the first step, 0-100, one decimal. */
export function funnelRates(
  funnel: Metrics['funnel'],
): { step: FunnelStep; users: number; rate: number }[] {
  const base = funnel[0]?.users ?? 0;
  return funnel.map((f) => ({
    ...f,
    rate: base === 0 ? 0 : Math.round((1000 * f.users) / base) / 10,
  }));
}

/** DAU / MAU: how many of this month's people come back on a given day. */
export function stickiness(dau: number, mau: number): number | null {
  if (mau === 0) return null;
  return Math.round((1000 * dau) / mau) / 10;
}

export function percent(value: number | null): string {
  return value === null ? '—' : `${value.toLocaleString('es')} %`;
}

export function duration(ms: number | null): string {
  if (ms === null) return '—';
  if (ms < 1000) return `${ms} ms`;
  return `${(ms / 1000).toLocaleString('es', { maximumFractionDigits: 1 })} s`;
}

export const EVENT_LABELS: Record<string, string> = {
  app_opened: 'Abrir la app',
  session_started: 'Sesiones',
  map_viewed: 'Mapa',
  chat_opened: 'Abrir chats',
  message_sent: 'Mensajes',
  circle_created: 'Crear círculo',
  circle_joined: 'Unirse a círculo',
  invite_created: 'Crear invitación',
  invite_shared: 'Compartir invitación',
  friend_request_sent: 'Solicitudes',
  friend_request_accepted: 'Amistades',
  search_performed: 'Búsquedas',
  profile_viewed: 'Ver perfiles',
  location_sharing_paused: 'Pausar ubicación',
  location_sharing_started: 'Reanudar ubicación',
  onboarding_completed: 'Bienvenida',
  report_submitted: 'Reportes',
  user_blocked: 'Bloqueos',
  help_article_viewed: 'Ayuda',
  data_export_requested: 'Exportar datos',
  signup_completed: 'Registros',
};

export const eventLabel = (name: string) => EVENT_LABELS[name] ?? name;
