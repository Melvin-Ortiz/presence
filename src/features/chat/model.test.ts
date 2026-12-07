import {
  addReaction,
  chatImagePath,
  conversationTitle,
  fitImage,
  groupReactions,
  messageSummary,
  removeReaction,
  messageStatus,
  previewText,
  totalUnread,
  typingLabel,
  upsertMessage,
  validateMessage,
  type ConversationRow,
  type Message,
} from './model';

const conv = (over: Partial<ConversationRow>): ConversationRow => ({
  id: 'c1',
  kind: 'direct',
  title: null,
  circle_id: null,
  circle_name: null,
  last_message_at: null,
  last_body: null,
  last_kind: null,
  last_sender: null,
  unread_count: 0,
  member_ids: ['me', 'ana'],
  member_names: ['Ana'],
  ...over,
});

const msg = (id: string, created_at: string, sender_id = 'me'): Message => ({
  id,
  conversation_id: 'c1',
  sender_id,
  kind: 'text',
  body: id,
  payload: null,
  created_at,
  deleted_at: null,
  reply_to: null,
});

describe('conversation list', () => {
  it('titles each kind of chat', () => {
    expect(conversationTitle(conv({}))).toBe('Ana');
    expect(conversationTitle(conv({ kind: 'circle', circle_name: 'Casa' }))).toBe('Casa');
    expect(conversationTitle(conv({ kind: 'group', title: 'Viaje' }))).toBe('Viaje');
  });
  it('previews the last message', () => {
    expect(previewText(conv({}), 'me')).toBe('Sin mensajes todavía');
    expect(
      previewText(
        conv({ last_kind: 'text', last_body: 'hola\n  qué tal', last_sender: 'me' }),
        'me',
      ),
    ).toBe('Tú: hola qué tal');
    expect(previewText(conv({ last_kind: 'location', last_sender: 'ana' }), 'me')).toBe(
      'Ubicación compartida',
    );
  });
  it('adds unread counts (bigint arrives as string or number)', () => {
    expect(totalUnread([{ unread_count: 2 }, { unread_count: '3' as unknown as number }])).toBe(5);
  });
});

describe('read receipts', () => {
  const m = msg('m1', '2026-12-07T10:00:00Z');
  it('is read only when every other member read past it', () => {
    expect(
      messageStatus(
        m,
        [
          { user_id: 'me', last_read_at: null },
          { user_id: 'ana', last_read_at: '2026-12-07T09:59:00Z' },
        ],
        'me',
      ),
    ).toBe('sent');
    expect(
      messageStatus(
        m,
        [
          { user_id: 'ana', last_read_at: '2026-12-07T10:00:00Z' },
          { user_id: 'beto', last_read_at: '2026-12-07T10:05:00Z' },
        ],
        'me',
      ),
    ).toBe('read');
    expect(
      messageStatus(
        m,
        [
          { user_id: 'ana', last_read_at: '2026-12-07T10:01:00Z' },
          { user_id: 'beto', last_read_at: null },
        ],
        'me',
      ),
    ).toBe('sent');
  });
  it('has no status for other people’s messages', () => {
    expect(messageStatus(msg('m2', '2026-12-07T10:00:00Z', 'ana'), [], 'me')).toBeNull();
  });
});

describe('typing and messages', () => {
  it('labels who is typing', () => {
    expect(typingLabel([])).toBeNull();
    expect(typingLabel(['Ana'])).toBe('Ana está escribiendo…');
    expect(typingLabel(['Ana', 'Beto'])).toBe('Ana y Beto están escribiendo…');
    expect(typingLabel(['A', 'B', 'C'])).toBe('Varias personas están escribiendo…');
  });
  it('dedupes and sorts newest first', () => {
    const list = [msg('b', '2026-12-07T10:01:00Z'), msg('a', '2026-12-07T10:00:00Z')];
    const out = upsertMessage(list, msg('c', '2026-12-07T10:02:00Z'));
    expect(out.map((x) => x.id)).toEqual(['c', 'b', 'a']);
    expect(upsertMessage(out, msg('c', '2026-12-07T10:02:00Z'))).toHaveLength(3);
  });
  it('validates text', () => {
    expect(validateMessage('  ')).toBe('Escribe un mensaje.');
    expect(validateMessage('x'.repeat(4001))).toBe('Máximo 4000 caracteres.');
    expect(validateMessage(' hola ')).toBeNull();
  });
});

describe('v2 chat helpers', () => {
  it('previews photos in the conversation list', () => {
    expect(previewText(conv({ last_kind: 'image', last_sender: 'me' }), 'me')).toBe('Tú: 📷 Foto');
  });

  it('summarizes each kind of message for quotes', () => {
    expect(messageSummary({ kind: 'text', body: ' hola\n  qué tal ', deleted_at: null })).toBe(
      'hola qué tal',
    );
    expect(messageSummary({ kind: 'image', body: null, deleted_at: null })).toBe('📷 Foto');
    expect(messageSummary({ kind: 'location', body: null, deleted_at: null })).toBe('📍 Ubicación');
    expect(messageSummary({ kind: 'text', body: 'x', deleted_at: '2026-12-08' })).toBe(
      'Mensaje eliminado',
    );
    expect(messageSummary({ kind: 'text', body: 'a'.repeat(200), deleted_at: null })).toHaveLength(
      80,
    );
  });

  it('groups reactions per message and emoji, marking mine', () => {
    const groups = groupReactions(
      [
        { message_id: 'm1', user_id: 'ana', emoji: '❤️' },
        { message_id: 'm1', user_id: 'me', emoji: '❤️' },
        { message_id: 'm1', user_id: 'beto', emoji: '😂' },
        { message_id: 'm2', user_id: 'beto', emoji: '👍' },
      ],
      'me',
      (u) => u.toUpperCase(),
    );
    expect(groups.get('m1')).toEqual([
      { emoji: '❤️', count: 2, mine: true, names: ['ANA', 'Tú'] },
      { emoji: '😂', count: 1, mine: false, names: ['BETO'] },
    ]);
    expect(groups.get('m2')?.[0]?.count).toBe(1);
  });

  it('adds a reaction once and removes it', () => {
    const r = { message_id: 'm1', user_id: 'me', emoji: '👍' };
    const once = addReaction(addReaction([], r), { ...r });
    expect(once).toHaveLength(1);
    expect(removeReaction(once, r)).toEqual([]);
  });

  it('fits photos inside the bubble keeping the aspect ratio', () => {
    expect(fitImage(4000, 3000, 240)).toEqual({ width: 240, height: 180 });
    expect(fitImage(1000, 2000, 240)).toEqual({ width: 120, height: 240 });
    expect(fitImage(100, 50, 240)).toEqual({ width: 100, height: 50 });
    expect(fitImage(undefined, 10, 240)).toEqual({ width: 240, height: 240 });
  });

  it('stores photos under the conversation folder', () => {
    expect(chatImagePath('c1', 'u1', 'image/png', 5)).toBe('c1/u1-5.png');
    expect(chatImagePath('c1', 'u1', 'image/heic', 5)).toBe('c1/u1-5.jpg');
  });
});
