// Per-field validation for the auth forms (docs/10, "Rediseño de acceso"). Tested.
// Uses the same rules as before (validation.ts); the server still has the last word.
import {
  validateDisplayName,
  validateEmail,
  validateNewPassword,
  validatePassword,
} from './validation';
import { birthYearError } from '@/features/profile/handle';

export type SignInErrors = { email?: string; password?: string };
export type RegisterErrors = SignInErrors & { name?: string; birthYear?: string; confirm?: string };

function clean<T extends object>(errors: T): T | null {
  return Object.values(errors).some(Boolean) ? errors : null;
}

export function signInErrors(email: string, password: string): SignInErrors | null {
  return clean({
    email: validateEmail(email) ?? undefined,
    password: password ? (validatePassword(password) ?? undefined) : 'Escribe tu contraseña.',
  });
}

export function registerErrors(input: {
  name: string;
  birthYear: string;
  email: string;
  password: string;
  confirm: string;
}): RegisterErrors | null {
  const passwordError = validatePassword(input.password);
  return clean({
    name: validateDisplayName(input.name) ?? undefined,
    birthYear: input.birthYear.trim()
      ? (birthYearError(input.birthYear) ?? undefined)
      : 'Escribe tu año de nacimiento.',
    email: validateEmail(input.email) ?? undefined,
    password: passwordError ?? undefined,
    confirm: passwordError
      ? undefined
      : (validateNewPassword(input.password, input.confirm) ?? undefined),
  });
}
