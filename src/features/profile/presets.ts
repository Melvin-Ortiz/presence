// v2 profile options (docs/10-plan-v2.md, bloque 6). Pure, tested.

export type AvatarCategory = 'animals' | 'people' | 'shapes' | 'faces';

export const AVATAR_CATEGORIES: readonly { id: AvatarCategory; label: string }[] = [
  { id: 'animals', label: 'Animales' },
  { id: 'people', label: 'Personas' },
  { id: 'shapes', label: 'Figuras' },
  { id: 'faces', label: 'Caras' },
];

/**
 * Avatar pack for people who do not want a photo. Each entry is stored as its emoji, so any
 * version of the app can show it; versions with the illustrated pack draw the artwork instead.
 */
export const AVATAR_PACK: readonly { emoji: string; label: string; category: AvatarCategory }[] = [
  { emoji: '🦊', label: 'Zorro', category: 'animals' },
  { emoji: '🐱', label: 'Gato', category: 'animals' },
  { emoji: '🐶', label: 'Perro', category: 'animals' },
  { emoji: '🐼', label: 'Panda', category: 'animals' },
  { emoji: '🐨', label: 'Koala', category: 'animals' },
  { emoji: '🦁', label: 'León', category: 'animals' },
  { emoji: '🐯', label: 'Tigre', category: 'animals' },
  { emoji: '🐻', label: 'Oso', category: 'animals' },
  { emoji: '🐰', label: 'Conejo', category: 'animals' },
  { emoji: '🦉', label: 'Búho', category: 'animals' },
  { emoji: '🐧', label: 'Pingüino', category: 'animals' },
  { emoji: '🐸', label: 'Rana', category: 'animals' },
  { emoji: '🐵', label: 'Mono', category: 'animals' },
  { emoji: '🐢', label: 'Tortuga', category: 'animals' },
  { emoji: '🐙', label: 'Pulpo', category: 'animals' },
  { emoji: '🦄', label: 'Unicornio', category: 'animals' },
  { emoji: '🦋', label: 'Mariposa', category: 'animals' },
  { emoji: '🐝', label: 'Abeja', category: 'animals' },
  { emoji: '🦝', label: 'Mapache', category: 'animals' },
  { emoji: '🦥', label: 'Perezoso', category: 'animals' },
  { emoji: '🐘', label: 'Elefante', category: 'animals' },
  { emoji: '🦒', label: 'Jirafa', category: 'animals' },
  { emoji: '🐹', label: 'Hámster', category: 'animals' },
  { emoji: '🦔', label: 'Erizo', category: 'animals' },
  { emoji: '🦦', label: 'Nutria', category: 'animals' },
  { emoji: '🐳', label: 'Ballena', category: 'animals' },
  { emoji: '🦜', label: 'Loro', category: 'animals' },
  { emoji: '🐊', label: 'Cocodrilo', category: 'animals' },
  { emoji: '🐲', label: 'Dragón', category: 'animals' },
  { emoji: '🐺', label: 'Lobo', category: 'animals' },
  { emoji: '🧑', label: 'Persona', category: 'people' },
  { emoji: '👩', label: 'Mujer', category: 'people' },
  { emoji: '👨', label: 'Hombre', category: 'people' },
  { emoji: '👧', label: 'Niña', category: 'people' },
  { emoji: '👦', label: 'Niño', category: 'people' },
  { emoji: '👵', label: 'Abuela', category: 'people' },
  { emoji: '👴', label: 'Abuelo', category: 'people' },
  { emoji: '🧑‍🚀', label: 'Astronauta', category: 'people' },
  { emoji: '🧑‍🎨', label: 'Artista', category: 'people' },
  { emoji: '🧑‍💻', label: 'Programador', category: 'people' },
  { emoji: '🧑‍🍳', label: 'Cocinero', category: 'people' },
  { emoji: '🧑‍🎤', label: 'Cantante', category: 'people' },
  { emoji: '🦸', label: 'Superhéroe', category: 'people' },
  { emoji: '🧙', label: 'Mago', category: 'people' },
  { emoji: '🥷', label: 'Ninja', category: 'people' },
  { emoji: '🧜', label: 'Sirena', category: 'people' },
  { emoji: '🧚', label: 'Hada', category: 'people' },
  { emoji: '🧞', label: 'Genio', category: 'people' },
  { emoji: '🧑‍🔬', label: 'Científico', category: 'people' },
  { emoji: '🧑‍🚒', label: 'Bombero', category: 'people' },
  { emoji: '🧑‍✈️', label: 'Piloto', category: 'people' },
  { emoji: '🧑‍🌾', label: 'Granjero', category: 'people' },
  { emoji: '🧛', label: 'Vampiro', category: 'people' },
  { emoji: '👸', label: 'Princesa', category: 'people' },
  { emoji: '🏴‍☠️', label: 'Pirata', category: 'people' },
  { emoji: '⭐', label: 'Estrella', category: 'shapes' },
  { emoji: '🌙', label: 'Luna', category: 'shapes' },
  { emoji: '☀️', label: 'Sol', category: 'shapes' },
  { emoji: '🪐', label: 'Planeta', category: 'shapes' },
  { emoji: '⚡', label: 'Rayo', category: 'shapes' },
  { emoji: '🔥', label: 'Fuego', category: 'shapes' },
  { emoji: '🌈', label: 'Arcoíris', category: 'shapes' },
  { emoji: '💎', label: 'Diamante', category: 'shapes' },
  { emoji: '❤️', label: 'Corazón', category: 'shapes' },
  { emoji: '🍀', label: 'Trébol', category: 'shapes' },
  { emoji: '🌻', label: 'Girasol', category: 'shapes' },
  { emoji: '🌵', label: 'Cactus', category: 'shapes' },
  { emoji: '🚀', label: 'Cohete', category: 'shapes' },
  { emoji: '🎧', label: 'Auriculares', category: 'shapes' },
  { emoji: '🎮', label: 'Mando', category: 'shapes' },
  { emoji: '⚽', label: 'Balón', category: 'shapes' },
  { emoji: '🤖', label: 'Robot', category: 'shapes' },
  { emoji: '👽', label: 'Alienígena', category: 'shapes' },
  { emoji: '👻', label: 'Fantasma', category: 'shapes' },
  { emoji: '🎸', label: 'Guitarra', category: 'shapes' },
  { emoji: '🍕', label: 'Pizza', category: 'shapes' },
  { emoji: '🍩', label: 'Dona', category: 'shapes' },
  { emoji: '🌊', label: 'Ola', category: 'shapes' },
  { emoji: '❄️', label: 'Copo de nieve', category: 'shapes' },
  { emoji: '😀', label: 'Sonrisa', category: 'faces' },
  { emoji: '😎', label: 'Gafas de sol', category: 'faces' },
  { emoji: '🥰', label: 'Enamorado', category: 'faces' },
  { emoji: '🤓', label: 'Lentes', category: 'faces' },
  { emoji: '😴', label: 'Dormido', category: 'faces' },
  { emoji: '🤠', label: 'Vaquero', category: 'faces' },
  { emoji: '🥳', label: 'Fiesta', category: 'faces' },
  { emoji: '😇', label: 'Angelito', category: 'faces' },
  { emoji: '🤩', label: 'Asombro', category: 'faces' },
  { emoji: '🥹', label: 'Conmovido', category: 'faces' },
  { emoji: '😏', label: 'Pícaro', category: 'faces' },
  { emoji: '🤪', label: 'Chistoso', category: 'faces' },
  { emoji: '🧐', label: 'Curioso', category: 'faces' },
  { emoji: '🥸', label: 'Disfraz', category: 'faces' },
];

/** Category an emoji avatar belongs to (to open the picker on it), or the first one. */
export function avatarCategory(emoji: string | null | undefined): AvatarCategory {
  return AVATAR_PACK.find((a) => a.emoji === emoji)?.category ?? 'animals';
}

/** Spanish name of an avatar for screen readers. */
export function avatarLabel(emoji: string): string {
  return AVATAR_PACK.find((a) => a.emoji === emoji)?.label ?? emoji;
}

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
