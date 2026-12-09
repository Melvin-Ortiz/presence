import type { Message } from './model';

const MONTHS = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

export type GalleryItem =
  | { type: 'month'; key: string; label: string; count: number }
  | { type: 'row'; key: string; photos: Message[] };

/** "Diciembre 2026", or "Este mes" for the current month. */
export function monthLabel(iso: string, now = new Date()): string {
  const d = new Date(iso);
  if (d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth()) return 'Este mes';
  return `${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

/**
 * Photos (newest first) as a flat list of month headers and rows of `columns` tiles, ready for
 * a virtualized list.
 */
export function buildGallery(
  photos: readonly Message[],
  columns: number,
  now = new Date(),
): GalleryItem[] {
  const months: { key: string; label: string; photos: Message[] }[] = [];
  for (const p of photos) {
    const d = new Date(p.created_at);
    const key = `${d.getFullYear()}-${d.getMonth()}`;
    const last = months[months.length - 1];
    if (last?.key === key) last.photos.push(p);
    else months.push({ key, label: monthLabel(p.created_at, now), photos: [p] });
  }
  const items: GalleryItem[] = [];
  for (const m of months) {
    items.push({ type: 'month', key: `m-${m.key}`, label: m.label, count: m.photos.length });
    for (let i = 0; i < m.photos.length; i += columns) {
      const row = m.photos.slice(i, i + columns);
      items.push({ type: 'row', key: `r-${row[0].id}`, photos: row });
    }
  }
  return items;
}

export type SenderOption = { value: string; label: string; count: number };

/**
 * Filter chips: everyone, then you, then each other sender by first name, most photos first.
 * Only offered when more than one person sent photos.
 */
export function senderOptions(
  photos: readonly Message[],
  myId: string,
  names: ReadonlyMap<string, string>,
): SenderOption[] {
  const counts = new Map<string, number>();
  for (const p of photos) counts.set(p.sender_id, (counts.get(p.sender_id) ?? 0) + 1);
  if (counts.size < 2) return [];
  const others = [...counts.entries()]
    .filter(([id]) => id !== myId)
    .sort((a, b) => b[1] - a[1])
    .map(([id, count]) => ({
      value: id,
      label: (names.get(id) ?? 'Alguien').split(' ')[0],
      count,
    }));
  const mine = counts.get(myId);
  return [
    { value: 'all', label: 'Todas', count: photos.length },
    ...(mine ? [{ value: myId, label: 'Tuyas', count: mine }] : []),
    ...others,
  ];
}
