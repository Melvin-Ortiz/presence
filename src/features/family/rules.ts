// Family mode (D37): pure helpers shared by the screens. The rules themselves live in the
// database (migration 20270102000000_family_mode.sql); these only shape what the app shows.

export type FamilyRole = 'guardian' | 'child';
export type FamilyMembership = { circle_id: string; family_role: FamilyRole; restricted: boolean };
export type PauseMinutes = 30 | 60 | 120;

export const PAUSE_REQUEST_OPTIONS: { minutes: PauseMinutes; label: string }[] = [
  { minutes: 30, label: '30 min' },
  { minutes: 60, label: '1 hora' },
  { minutes: 120, label: '2 horas' },
];

/** What guardians see, in the order of the join screen (text approved with the owner). */
export const GUARDIANS_SEE: string[] = [
  'Tu ubicación en tiempo real',
  'Tu historial de los últimos 30 días',
  'Tu nivel de batería',
  'Cuando llegas o sales de un lugar',
  'Si apagas la ubicación o quitas un permiso',
];

export function minutesLabel(minutes: number): string {
  if (minutes === 30) return '30 minutos';
  if (minutes === 60) return '1 hora';
  return `${minutes / 60} horas`;
}

export function pauseRequestedText(minutes: number): string {
  return `Le pediste a tus tutores una pausa de ${minutesLabel(minutes)}.`;
}

export function roleLabel(role: FamilyRole | null | undefined): string | null {
  if (role === 'guardian') return 'Tutor';
  if (role === 'child') return 'Menor';
  return null;
}

/** Restricted in any family circle: no pause, no hide from guardians, no leaving. */
export function isRestricted(list: FamilyMembership[] | undefined): boolean {
  return !!list?.some((m) => m.family_role === 'child' && m.restricted);
}

export function isGuardian(list: FamilyMembership[] | undefined): boolean {
  return !!list?.some((m) => m.family_role === 'guardian');
}

/**
 * The "you are 18 now" message shows once: when the app saw the person restricted before and
 * now sees a child role with no restriction.
 */
export function turnedAdult(wasRestricted: boolean, list: FamilyMembership[] | undefined): boolean {
  if (!wasRestricted || !list) return false;
  return list.some((m) => m.family_role === 'child') && !isRestricted(list);
}

/** The family_consent_needed error carries the invite role in its hint. */
export function consentRole(error: unknown): FamilyRole | null {
  if (typeof error !== 'object' || error === null) return null;
  const e = error as { message?: unknown; hint?: unknown };
  if (!String(e.message ?? '').includes('family_consent_needed')) return null;
  return e.hint === 'guardian' ? 'guardian' : 'child';
}

/** Required permissions for a restricted minor: those that keep the location flowing. */
export const FAMILY_REQUIRED = [
  'location_foreground',
  'location_background',
  'location_precise',
  'notifications',
  'battery',
] as const;

export function missingFamilyPermissions(
  snapshot: Partial<Record<string, string>>,
  available: readonly string[],
): string[] {
  return FAMILY_REQUIRED.filter((p) => {
    if (!available.includes(p)) return false;
    const state = snapshot[p];
    // The battery check needs the native module; when it cannot be read, do not lock the app.
    if (p === 'battery' && (state === undefined || state === 'undetermined')) return false;
    return state !== 'granted';
  });
}
