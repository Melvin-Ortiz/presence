// Presence's own stickers (assets/images/stickers). A sticker message stores only its id:
// kind 'sticker', payload { sticker: '<id>' }. The files are required in stickers-art.ts.
export const STICKERS: readonly { id: string; name: string }[] = [
  { id: 'hola', name: 'Hola' },
  { id: 'llegue', name: 'Ya llegué' },
  { id: 'en-camino', name: 'En camino' },
  { id: 'te-espero', name: 'Te espero' },
  { id: 'pulgar', name: 'Pulgar arriba' },
  { id: 'corazon', name: 'Corazón' },
  { id: 'risa', name: 'Risa' },
  { id: 'duda', name: 'Duda' },
  { id: 'dormido', name: 'Dormido' },
  { id: 'fiesta', name: 'Fiesta' },
  { id: 'abrazo', name: 'Abrazo' },
  { id: 'perdon', name: 'Perdón' },
];

export function stickerName(id: string | undefined): string {
  return STICKERS.find((s) => s.id === id)?.name ?? 'Sticker';
}

export function isSticker(id: unknown): id is string {
  return typeof id === 'string' && STICKERS.some((s) => s.id === id);
}
