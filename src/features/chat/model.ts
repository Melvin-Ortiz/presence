// Pure chat helpers (tested).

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
};

export type Message = {
  id: string;
  conversation_id: string;
  sender_id: string;
  kind: 'text' | 'location' | 'image';
  body: string | null;
  payload: { lat?: number; lng?: number; accuracy_m?: number | null } | null;
  created_at: string;
  deleted_at: string | null;
};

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
