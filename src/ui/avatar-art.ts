// Illustrated avatar pack (docs/11-prompts-de-imagen.md, «Paquete de avatares»). Keyed by the
// emoji the profile stores: when an illustration exists it is drawn instead of the emoji.
// Entries are require() results: add them here as the generated files arrive in assets/images/avatars/.
export const AVATAR_ART: Readonly<Partial<Record<string, number>>> = {};

export function avatarArt(emoji: string | null | undefined): number | null {
  return (emoji && AVATAR_ART[emoji]) || null;
}
