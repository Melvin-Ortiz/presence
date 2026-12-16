// Pure chat helpers (tested).
import { stickerName } from './stickers';

export type ConversationRow = {
  id: string;
  kind: 'direct' | 'group' | 'circle';
  title: string | null;
  circle_id: string | null;
  circle_name: string | null;
  last_message_at: string | null;
  last_body: string | null;
  last_kind: string | null;
  last_sender: string | null;
  unread_count: number;
  member_ids: string[];
  member_names: string[] | null;
  /** Direct chats only: a message request (docs/SOCIAL.md, phase 2). */
  request_state?: 'pending' | 'accepted' | 'declined' | null;
  request_by?: string | null;
};

export type Message = {
  id: string;
  conversation_id: string;
  sender_id: string;
  kind: 'text' | 'location' | 'image' | 'audio' | 'video' | 'file' | 'sticker';
  body: string | null;
  payload: {
    lat?: number;
    lng?: number;
    accuracy_m?: number | null;
    path?: string;
    width?: number;
    height?: number;
    /** Voice notes: length in ms and 0-100 bars for the player's waveform. */
    duration_ms?: number;
    waveform?: number[];
    /** Documents: shown name, bytes and type. */
    name?: string;
    size?: number;
    mime?: string;
    /** Stickers: the id of one of the app's own stickers. */
    sticker?: string;
    /** SOS, "Ya llegué", low battery and places (D35). */
    event?: string;
    place?: string;
    battery?: number;
    /** When an alert happened (ms), if it was sent later for lack of signal. */
    at?: number;
  } | null;
  created_at: string;
  deleted_at: string | null;
  reply_to: string | null;
};

export type Reaction = { message_id: string; user_id: string; emoji: string };

/** One-tap reactions in the long-press menu. */
export const QUICK_REACTIONS = ['❤️', '👍', '😂', '😮', '😢', '🙏'] as const;

export type ReadMarker = { user_id: string; last_read_at: string | null };

export function conversationTitle(c: ConversationRow): string {
  if (c.kind === 'circle') return c.circle_name ?? 'Círculo';
  if (c.kind === 'group') return c.title ?? 'Grupo';
  return c.member_names?.[0] ?? 'Chat';
}

export function previewText(c: ConversationRow, myId: string): string {
  if (!c.last_kind) return 'Sin mensajes todavía';
  const who = c.last_sender === myId ? 'Tú: ' : '';
  if (c.last_kind === 'location') return `${who}Ubicación compartida`;
  if (c.last_kind === 'image') return `${who}📷 Foto`;
  if (c.last_kind === 'audio') return `${who}🎤 Nota de voz`;
  if (c.last_kind === 'video') return `${who}🎬 Video`;
  if (c.last_kind === 'file') return `${who}📄 Documento`;
  if (c.last_kind === 'sticker') return `${who}Sticker`;
  return `${who}${(c.last_body ?? '').replace(/\s+/g, ' ').trim()}`;
}

/** "Enviado" until every other member has read up to the message, then "Leído". */
export function messageStatus(
  message: Pick<Message, 'sender_id' | 'created_at'>,
  markers: readonly ReadMarker[],
  myId: string,
): 'sent' | 'read' | null {
  if (message.sender_id !== myId) return null;
  const others = markers.filter((m) => m.user_id !== myId);
  if (others.length === 0) return 'sent';
  const t = new Date(message.created_at).getTime();
  const allRead = others.every((m) => m.last_read_at && new Date(m.last_read_at).getTime() >= t);
  return allRead ? 'read' : 'sent';
}

export function typingLabel(names: readonly string[]): string | null {
  if (names.length === 0) return null;
  if (names.length === 1) return `${names[0]} está escribiendo…`;
  if (names.length === 2) return `${names[0]} y ${names[1]} están escribiendo…`;
  return 'Varias personas están escribiendo…';
}

/** Adds a message once (Realtime and the send response can both deliver it), newest first. */
export function upsertMessage(list: readonly Message[], m: Message): Message[] {
  const without = list.filter((x) => x.id !== m.id);
  return [...without, m].sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export const MAX_MESSAGE_LENGTH = 4000;

export function validateMessage(body: string): string | null {
  const t = body.trim();
  if (!t) return 'Escribe un mensaje.';
  if (t.length > MAX_MESSAGE_LENGTH) return `Máximo ${MAX_MESSAGE_LENGTH} caracteres.`;
  return null;
}

export function totalUnread(list: readonly Pick<ConversationRow, 'unread_count'>[]): number {
  return list.reduce((n, c) => n + Number(c.unread_count || 0), 0);
}

/** Short text for a message (reply quotes, accessibility labels). */
export function messageSummary(
  m: Pick<Message, 'kind' | 'body' | 'deleted_at'> & { payload?: Message['payload'] },
): string {
  if (m.deleted_at) return 'Mensaje eliminado';
  if (m.kind === 'location') return '📍 Ubicación';
  if (m.kind === 'image') return '📷 Foto';
  if (m.kind === 'audio') return '🎤 Nota de voz';
  if (m.kind === 'video') return '🎬 Video';
  if (m.kind === 'file') return `📄 ${m.payload?.name ?? 'Documento'}`;
  if (m.kind === 'sticker') return `Sticker: ${stickerName(m.payload?.sticker)}`;
  const t = (m.body ?? '').replace(/\s+/g, ' ').trim();
  return t.length > 80 ? `${t.slice(0, 79)}…` : t;
}

export type ReactionGroup = { emoji: string; count: number; mine: boolean; names: string[] };

/** Reactions grouped per message, then per emoji (first reacted first). */
export function groupReactions(
  reactions: readonly Reaction[],
  myId: string,
  nameOf: (userId: string) => string = () => '',
): Map<string, ReactionGroup[]> {
  const out = new Map<string, ReactionGroup[]>();
  for (const r of reactions) {
    const groups = out.get(r.message_id) ?? [];
    let g = groups.find((x) => x.emoji === r.emoji);
    if (!g) {
      g = { emoji: r.emoji, count: 0, mine: false, names: [] };
      groups.push(g);
    }
    g.count += 1;
    g.mine ||= r.user_id === myId;
    g.names.push(r.user_id === myId ? 'Tú' : nameOf(r.user_id));
    out.set(r.message_id, groups);
  }
  return out;
}

const sameReaction = (a: Reaction, b: Reaction) =>
  a.message_id === b.message_id && a.user_id === b.user_id && a.emoji === b.emoji;

/** Adds a reaction once (the realtime echo and the local update can both arrive). */
export function addReaction(list: readonly Reaction[], r: Reaction): Reaction[] {
  return list.some((x) => sameReaction(x, r)) ? [...list] : [...list, r];
}

export function removeReaction(list: readonly Reaction[], r: Reaction): Reaction[] {
  return list.filter((x) => !sameReaction(x, r));
}

/** Fits a photo inside a max box keeping its aspect ratio; square fallback when unknown. */
export function fitImage(
  width: number | undefined,
  height: number | undefined,
  max: number,
): { width: number; height: number } {
  if (!width || !height || width <= 0 || height <= 0) return { width: max, height: max };
  const scale = Math.min(max / width, max / height, 1);
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

/** Storage path for a chat photo: <conversation>/<sender>-<time>.<ext> (see chat_v2 policies). */
export function chatImagePath(
  conversationId: string,
  senderId: string,
  mimeType: string,
  now: number,
): string {
  const ext = mimeType === 'image/png' ? 'png' : mimeType === 'image/webp' ? 'webp' : 'jpg';
  return `${conversationId}/${senderId}-${now}.${ext}`;
}

/** List time like messaging apps: "14:05" today, "Ayer", "lun" this week, "3/12" before. */
export function chatTime(iso: string, now = new Date()): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const day = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((day(now) - day(d)) / 86_400_000);
  if (diff <= 0) {
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }
  if (diff === 1) return 'Ayer';
  if (diff < 7) return ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'][d.getDay()];
  return `${d.getDate()}/${d.getMonth() + 1}`;
}

export type ChatFilter = 'all' | 'unread' | 'circles' | 'groups';

/** Lowercase without accents, so "lucia" finds "Lucía". */
export function foldText(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

/** Search (title or last message, accents ignored) plus the filter chips of the chat list. */
export function filterConversations<T extends ConversationRow>(
  list: readonly T[],
  query: string,
  filter: ChatFilter,
  title: (c: T) => string,
): T[] {
  const norm = foldText;
  const q = norm(query.trim());
  return list.filter((c) => {
    if (filter === 'unread' && c.unread_count === 0) return false;
    if (filter === 'circles' && c.kind !== 'circle') return false;
    if (filter === 'groups' && c.kind === 'circle') return false;
    if (!q) return true;
    return norm(title(c)).includes(q) || norm(c.last_body ?? '').includes(q);
  });
}

function startOfDay(d: Date): number {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

/** Day separator text: "Hoy", "Ayer", "lunes 7 dic", or "7 dic 2025" in another year. */
export function dayLabel(iso: string, now = new Date()): string {
  const d = new Date(iso);
  const diff = Math.round((startOfDay(now) - startOfDay(d)) / 86_400_000);
  if (diff <= 0) return 'Hoy';
  if (diff === 1) return 'Ayer';
  const months = [
    'ene',
    'feb',
    'mar',
    'abr',
    'may',
    'jun',
    'jul',
    'ago',
    'sep',
    'oct',
    'nov',
    'dic',
  ];
  const days = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const base = `${d.getDate()} ${months[d.getMonth()]}`;
  if (d.getFullYear() !== now.getFullYear()) return `${base} ${d.getFullYear()}`;
  return diff < 7 ? `${days[d.getDay()]} ${base}` : base;
}

/** True when two messages fall on different calendar days (separator between them). */
export function differentDay(a: string, b: string): boolean {
  return startOfDay(new Date(a)) !== startOfDay(new Date(b));
}

/** Consecutive messages of the same person within 5 minutes read as one block. */
export function sameBlock(
  a: Pick<Message, 'sender_id' | 'created_at'> | undefined,
  b: Pick<Message, 'sender_id' | 'created_at'> | undefined,
): boolean {
  if (!a || !b || a.sender_id !== b.sender_id) return false;
  if (differentDay(a.created_at, b.created_at)) return false;
  return (
    Math.abs(new Date(a.created_at).getTime() - new Date(b.created_at).getTime()) <= 5 * 60_000
  );
}
