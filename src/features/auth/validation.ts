export const MIN_PASSWORD_LENGTH = 8;
export const MAX_DISPLAY_NAME_LENGTH = 40;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Returns an error message in Spanish, or null when the value is valid. */
export function validateEmail(value: string): string | null {
  const email = value.trim();
  if (!email) return 'Escribe tu correo.';
  if (!EMAIL_PATTERN.test(email)) return 'Ese correo no parece válido.';
  return null;
}

export function validatePassword(value: string): string | null {
  if (value.length < MIN_PASSWORD_LENGTH) {
    return `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`;
  }
  return null;
}

export function validateDisplayName(value: string): string | null {
  const name = value.trim();
  if (!name) return 'Escribe tu nombre.';
  if (name.length > MAX_DISPLAY_NAME_LENGTH) {
    return `El nombre puede tener hasta ${MAX_DISPLAY_NAME_LENGTH} caracteres.`;
  }
  return null;
}

export function validateCircleName(value: string): string | null {
  const name = value.trim();
  if (!name) return 'Ponle un nombre al círculo.';
  if (name.length > 40) return 'El nombre puede tener hasta 40 caracteres.';
  return null;
}

/** New password: valid and typed the same twice. */
export function validateNewPassword(password: string, confirm: string): string | null {
  return (
    validatePassword(password) ?? (password === confirm ? null : 'Las contraseñas no coinciden.')
  );
}

export type PasswordStrength = { score: 0 | 1 | 2 | 3; label: string };

/**
 * Rough guide shown while typing a new password: length plus the kinds of characters used
 * (lowercase, uppercase, digits, symbols). Only the 8-character minimum is enforced.
 */
export function passwordStrength(value: string): PasswordStrength {
  if (value.length < MIN_PASSWORD_LENGTH) return { score: 0, label: 'Muy corta' };
  const kinds = [/[a-zà-ÿñ]/, /[A-ZÀ-ÝÑ]/, /\d/, /[^\p{L}\d]/u].filter((r) => r.test(value)).length;
  if (value.length >= 12 && kinds >= 3) return { score: 3, label: 'Fuerte' };
  if (value.length >= 10 && kinds >= 2) return { score: 2, label: 'Buena' };
  return { score: 1, label: 'Aceptable' };
}
