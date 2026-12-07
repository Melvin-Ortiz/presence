// Guided onboarding (docs/10-plan-v2.md, bloque 4): intro slides, then one screen per pending
// permission, then a summary. Pure so the progress math can be tested.
import type { PermissionId } from '@/permissions/catalog';
import type { PermissionState } from '@/permissions/status';

export type IntroSlide = {
  key: string;
  icon: 'people' | 'chatbubbles' | 'shield-checkmark';
  title: string;
  body: string;
};

export const INTRO_SLIDES: readonly IntroSlide[] = [
  {
    key: 'map',
    icon: 'people',
    title: 'Mira dónde está tu gente',
    body: 'Comparte tu ubicación en tiempo real solo con las personas de tus círculos.',
  },
  {
    key: 'chat',
    icon: 'chatbubbles',
    title: 'Conversa sin salir del mapa',
    body: 'Cada círculo tiene su chat. También puedes escribir a alguien o enviar tu ubicación con un toque.',
  },
  {
    key: 'privacy',
    icon: 'shield-checkmark',
    title: 'Tú tienes el control',
    body: 'Pausa cuando quieras. Nadie fuera de tus círculos ve dónde estás, y puedes borrar tu cuenta en cualquier momento.',
  },
];

/** Icon shown above each permission explainer (texts come from the catalog, docs/03). */
export const PERMISSION_ICONS: Record<PermissionId, string> = {
  location_foreground: 'location',
  location_background: 'navigate-circle',
  location_precise: 'locate',
  notifications: 'notifications',
  battery: 'battery-charging',
  background_refresh: 'refresh-circle',
  activity: 'walk',
};

export type Phase =
  { kind: 'intro'; index: number } | { kind: 'permission'; index: number } | { kind: 'done' };

/** Overall progress 0..1 across slides and permission steps (the summary is 1). */
export function progress(phase: Phase, permissionCount: number): number {
  const total = INTRO_SLIDES.length + permissionCount;
  if (phase.kind === 'done' || total === 0) return 1;
  const position = phase.kind === 'intro' ? phase.index : INTRO_SLIDES.length + phase.index;
  return Math.min(1, (position + 1) / (total + 1));
}

/** Next phase after the intro slide `index`: more slides, the first permission, or done. */
export function afterIntro(index: number, permissionCount: number): Phase {
  if (index + 1 < INTRO_SLIDES.length) return { kind: 'intro', index: index + 1 };
  return permissionCount > 0 ? { kind: 'permission', index: 0 } : { kind: 'done' };
}

export type SummaryTone = 'ok' | 'warn' | 'danger' | 'neutral';
export type SummaryStatus = {
  label: string;
  tone: SummaryTone;
  /** What tapping the row's action does: show the system dialog, open Settings, or nothing. */
  action: 'request' | 'settings' | null;
};

/**
 * Honest status for one row of the onboarding summary (docs: "Rediseño 05"): only "Activado"
 * when the system confirms it; precise location reads "Limitado" when the person allowed an
 * approximate location; required permissions that are off are red, the rest amber.
 */
export function summaryStatus(
  id: PermissionId,
  state: PermissionState | undefined,
  foreground: PermissionState | undefined,
  required: boolean,
): SummaryStatus {
  if (state === 'granted') return { label: 'Activado', tone: 'ok', action: null };
  const off: SummaryTone = required ? 'danger' : 'warn';
  if (id === 'location_precise' && foreground === 'granted') {
    return {
      label: 'Limitado',
      tone: 'warn',
      action: state === 'blocked' ? 'settings' : 'request',
    };
  }
  if (id === 'battery' || id === 'background_refresh') {
    return { label: 'Revisar', tone: 'warn', action: state === 'blocked' ? 'settings' : 'request' };
  }
  switch (state) {
    case 'blocked':
      return { label: 'Requiere ajustes', tone: off, action: 'settings' };
    case 'denied':
      return { label: 'No permitido', tone: off, action: 'request' };
    default:
      return { label: 'Pendiente', tone: 'warn', action: 'request' };
  }
}
