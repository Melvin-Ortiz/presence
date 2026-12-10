// Usernames, bios and birth years (social phase 3). The database checks the same rules
// (supabase/migrations/20261213000000_social_profiles.sql); these give instant feedback.

export const USERNAME_MIN = 3;
export const USERNAME_MAX = 24;
export const BIO_MAX = 160;
export const MIN_AGE = 13;

/** What people type becomes a valid-looking handle: lowercase, no @, no spaces or accents. */
export function normalizeUsername(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/^@+/, '')
    .replace(/[^a-z0-9._]/g, '')
    .slice(0, USERNAME_MAX);
}

/** Short Spanish message, or null when the format is fine. */
export function usernameError(name: string): string | null {
  if (name.length < USERNAME_MIN) return `Mínimo ${USERNAME_MIN} caracteres.`;
  if (name.length > USERNAME_MAX) return `Máximo ${USERNAME_MAX} caracteres.`;
  if (!/^[a-z0-9._]+$/.test(name)) return 'Solo letras, números, punto y guion bajo.';
  if (name.startsWith('.') || name.endsWith('.')) return 'No puede empezar ni terminar en punto.';
  if (name.includes('..')) return 'No uses dos puntos seguidos.';
  return null;
}

export type UsernameStatus = 'available' | 'taken' | 'reserved' | 'invalid' | 'mine';

export function usernameStatusLabel(status: UsernameStatus): { text: string; ok: boolean } {
  switch (status) {
    case 'available':
      return { text: 'Disponible', ok: true };
    case 'mine':
      return { text: 'Es tu usuario', ok: true };
    case 'taken':
      return { text: 'Ya está en uso', ok: false };
    case 'reserved':
      return { text: 'Ese nombre está reservado', ok: false };
    case 'invalid':
      return { text: 'Formato no válido', ok: false };
  }
}

/** Trimmed bio, or null when empty. */
export function normalizeBio(input: string): string | null {
  const bio = input.replace(/\s+\n/g, '\n').trim();
  return bio ? bio : null;
}

export function bioError(input: string): string | null {
  return input.trim().length > BIO_MAX ? `Máximo ${BIO_MAX} caracteres.` : null;
}

/** Parses a typed birth year; null when it is not a plausible year for a user. */
export function parseBirthYear(input: string, now = new Date()): number | null {
  if (!/^\d{4}$/.test(input.trim())) return null;
  const year = Number(input.trim());
  const current = now.getFullYear();
  if (year < current - 110 || year > current) return null;
  return year;
}

export function birthYearError(input: string, now = new Date()): string | null {
  if (!input.trim()) return null; // optional
  const year = parseBirthYear(input, now);
  if (year === null) return 'Escribe un año válido, por ejemplo 1995.';
  if (now.getFullYear() - year < MIN_AGE) return `Presence es para mayores de ${MIN_AGE} años.`;
  return null;
}

/**
 * Same rule as the database: with only the year, an adult for sure is 19+ by year difference,
 * a minor for sure under 18. In between we wait a year before search opens.
 */
export function ageGroup(
  birthYear: number | null | undefined,
  now = new Date(),
): 'unknown' | 'minor' | 'unsure' | 'adult' {
  if (!birthYear) return 'unknown';
  const diff = now.getFullYear() - birthYear;
  if (diff < 18) return 'minor';
  if (diff >= 19) return 'adult';
  return 'unsure';
}
