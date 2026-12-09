import {
  foldText,
  dayLabel,
  differentDay,
  sameBlock,
  chatTime,
  filterConversations,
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
    expect(previewText(conv({ last_kind: 'audio', last_sender: 'me' }), 'me')).toBe(
      'Tú: 🎤 Nota de voz',
    );
    expect(messageSummary({ kind: 'audio', body: null, deleted_at: null })).toBe('🎤 Nota de voz');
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

describe('chatTime', () => {
  const now = new Date(2026, 11, 8, 15, 0); // Tue 8 Dec 2026
  it('formats like a messaging app', () => {
    expect(chatTime(new Date(2026, 11, 8, 9, 5).toISOString(), now)).toBe('09:05');
    expect(chatTime(new Date(2026, 11, 7, 22, 0).toISOString(), now)).toBe('Ayer');
    expect(chatTime(new Date(2026, 11, 4, 10, 0).toISOString(), now)).toBe('vie');
    expect(chatTime(new Date(2026, 10, 20, 10, 0).toISOString(), now)).toBe('20/11');
    expect(chatTime('nope', now)).toBe('');
  });
});

describe('filterConversations', () => {
  const base = {
    title: null,
    circle_id: null,
    circle_name: null,
    last_message_at: null,
    last_kind: 'text',
    last_sender: null,
    member_ids: [],
    member_names: null,
  };
  const list = [
    { ...base, id: 'a', kind: 'circle' as const, last_body: 'Hola', unread_count: 2 },
    { ...base, id: 'b', kind: 'group' as const, last_body: 'Cancha a las 7', unread_count: 0 },
    { ...base, id: 'c', kind: 'direct' as const, last_body: 'Ya llegué', unread_count: 0 },
  ];
  const names: Record<string, string> = { a: 'Familia', b: 'Fútbol', c: 'Valentina' };
  const title = (c: { id: string }) => names[c.id];
  it('filters by chip', () => {
    expect(filterConversations(list, '', 'unread', title).map((c) => c.id)).toEqual(['a']);
    expect(filterConversations(list, '', 'circles', title).map((c) => c.id)).toEqual(['a']);
    expect(filterConversations(list, '', 'groups', title).map((c) => c.id)).toEqual(['b', 'c']);
  });
  it('searches title and last message ignoring accents', () => {
    expect(filterConversations(list, 'futbol', 'all', title).map((c) => c.id)).toEqual(['b']);
    expect(filterConversations(list, 'llegue', 'all', title).map((c) => c.id)).toEqual(['c']);
  });
});

describe('day separators and blocks', () => {
  const now = new Date(2026, 11, 8, 15, 0);
  it('labels days', () => {
    expect(dayLabel(new Date(2026, 11, 8, 1).toISOString(), now)).toBe('Hoy');
    expect(dayLabel(new Date(2026, 11, 7, 23).toISOString(), now)).toBe('Ayer');
    expect(dayLabel(new Date(2026, 11, 4, 9).toISOString(), now)).toBe('viernes 4 dic');
    expect(dayLabel(new Date(2026, 10, 2, 9).toISOString(), now)).toBe('2 nov');
    expect(dayLabel(new Date(2025, 10, 2, 9).toISOString(), now)).toBe('2 nov 2025');
  });
  it('groups close messages of the same sender', () => {
    const at = (h: number, m: number) => new Date(2026, 11, 8, h, m).toISOString();
    expect(
      sameBlock(
        { sender_id: 'a', created_at: at(10, 0) },
        { sender_id: 'a', created_at: at(10, 4) },
      ),
    ).toBe(true);
    expect(
      sameBlock(
        { sender_id: 'a', created_at: at(10, 0) },
        { sender_id: 'a', created_at: at(10, 9) },
      ),
    ).toBe(false);
    expect(
      sameBlock(
        { sender_id: 'a', created_at: at(10, 0) },
        { sender_id: 'b', created_at: at(10, 1) },
      ),
    ).toBe(false);
    expect(sameBlock(undefined, { sender_id: 'b', created_at: at(10, 1) })).toBe(false);
    expect(differentDay(at(10, 0), new Date(2026, 11, 7, 10).toISOString())).toBe(true);
  });
});

describe('foldText', () => {
  it('drops accents and case', () => {
    expect(foldText('Lucía FERNÁNDEZ')).toBe('lucia fernandez');
  });
});
