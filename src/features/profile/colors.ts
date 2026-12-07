/** Marker colors offered in the profile (AA contrast against white text). */
export const PROFILE_COLORS = [
  '#4F46E5', // indigo (default in the database)
  '#DB2777', // pink
  '#DC2626', // red
  '#C2410C', // orange
  '#15803D', // green
  '#0F766E', // teal
  '#0369A1', // blue
  '#7E22CE', // purple
] as const;

export const COLOR_NAMES: Record<(typeof PROFILE_COLORS)[number], string> = {
  '#4F46E5': 'Índigo',
  '#DB2777': 'Rosa',
  '#DC2626': 'Rojo',
  '#C2410C': 'Naranja',
  '#15803D': 'Verde',
  '#0F766E': 'Turquesa',
  '#0369A1': 'Azul',
  '#7E22CE': 'Morado',
};

/** Initials for the avatar placeholder: "ana maría" -> "AM". */
export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  const first = parts[0][0] ?? '';
  const last = parts.length > 1 ? (parts[parts.length - 1][0] ?? '') : '';
  return (first + last).toUpperCase();
}

/** Avatar files live at avatars/<userId>/avatar-<timestamp>.<ext> (see storage policies). */
export function avatarPath(userId: string, mimeType: string, now = Date.now()): string {
  const ext = mimeType === 'image/png' ? 'png' : mimeType === 'image/webp' ? 'webp' : 'jpg';
  return `${userId}/avatar-${now}.${ext}`;
}

/** Stable color for things without one of their own (group chats): same id, same color. */
export function colorFor(id: string): string {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return PROFILE_COLORS[h % PROFILE_COLORS.length];
}
