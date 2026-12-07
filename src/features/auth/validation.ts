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
