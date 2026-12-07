// v2 profile options (docs/10-plan-v2.md, bloque 6). Pure, tested.

/** Emoji avatars offered when the person does not want a photo. */
export const AVATAR_EMOJIS = [
  '😀',
  '😎',
  '🥰',
  '🤓',
  '😴',
  '🤠',
  '🥳',
  '😇',
  '🦊',
  '🐱',
  '🐶',
  '🐼',
  '🐨',
  '🦁',
  '🐸',
  '🐵',
  '🦄',
  '🐙',
  '🦋',
  '🐝',
  '🌻',
  '🌵',
  '🍀',
  '🌙',
  '⭐',
  '🔥',
  '⚡',
  '🌈',
  '⚽',
  '🎮',
  '🎧',
  '🚀',
] as const;

/** One-tap statuses; the person can also type their own. */
export const STATUS_PRESETS = [
  { emoji: '🏠', text: 'En casa' },
  { emoji: '💼', text: 'En el trabajo' },
  { emoji: '📚', text: 'Estudiando' },
  { emoji: '🚗', text: 'Manejando' },
  { emoji: '🏃', text: 'Haciendo ejercicio' },
  { emoji: '😴', text: 'Durmiendo' },
  { emoji: '🔕', text: 'No molestar' },
] as const;

export const STATUS_MAX = 60;

/** Trimmed status, or null when empty (the database rejects blank strings). */
export function normalizeStatus(text: string | null | undefined): string | null {
  const t = (text ?? '').replace(/\s+/g, ' ').trim();
  return t.length === 0 ? null : t;
}

export function validateStatus(text: string | null | undefined): string | null {
  const t = normalizeStatus(text);
  if (t && [...t].length > STATUS_MAX)
    return `El estado puede tener hasta ${STATUS_MAX} caracteres.`;
  return null;
}
