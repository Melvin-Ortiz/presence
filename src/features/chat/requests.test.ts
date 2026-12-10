import type { ConversationRow } from './model';
import {
  composerMode,
  isIncomingRequest,
  requestPreview,
  splitRequests,
  type DirectChatStatus,
} from './requests';

const row = (over: Partial<ConversationRow>): ConversationRow => ({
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
  member_ids: ['me', 'x'],
  member_names: ['X'],
  request_state: null,
  request_by: null,
  ...over,
});

const status = (over: Partial<DirectChatStatus>): DirectChatStatus => ({
  can_post: true,
  reason: null,
  request_state: null,
  request_mine: false,
  sent_in_request: 0,
  ...over,
});

describe('message requests', () => {
  it('only pending requests from someone else are incoming', () => {
    expect(isIncomingRequest(row({ request_state: 'pending', request_by: 'x' }), 'me')).toBe(true);
    expect(isIncomingRequest(row({ request_state: 'pending', request_by: 'me' }), 'me')).toBe(
      false,
    );
    expect(isIncomingRequest(row({ request_state: 'accepted', request_by: 'x' }), 'me')).toBe(
      false,
    );
    expect(isIncomingRequest(row({}), 'me')).toBe(false);
  });

  it('splits the inbox from the chat list, keeping the order', () => {
    const a = row({ id: 'a' });
    const b = row({ id: 'b', request_state: 'pending', request_by: 'x' });
    const c = row({ id: 'c', request_state: 'pending', request_by: 'me' });
    const { requests, chats } = splitRequests([a, b, c], 'me');
    expect(requests.map((r) => r.id)).toEqual(['b']);
    expect(chats.map((r) => r.id)).toEqual(['a', 'c']);
  });

  it('shows the right composer for each state', () => {
    expect(composerMode(undefined)).toEqual({ kind: 'open' });
    expect(composerMode(status({}))).toEqual({ kind: 'open' });
    expect(composerMode(status({ request_state: 'pending', request_mine: false }))).toEqual({
      kind: 'respond',
    });
    expect(
      composerMode(
        status({
          request_state: 'pending',
          request_mine: true,
          reason: 'request_text_only',
          sent_in_request: 1,
        }),
      ),
    ).toEqual({ kind: 'textOnly', hint: 'Te quedan 2 mensajes hasta que acepte.' });
    expect(
      composerMode(
        status({
          request_state: 'pending',
          request_mine: true,
          reason: 'request_text_only',
          sent_in_request: 2,
        }),
      ),
    ).toEqual({ kind: 'textOnly', hint: 'Te queda 1 mensaje hasta que acepte.' });
    expect(composerMode(status({ can_post: false, reason: 'request_limit' }))).toMatchObject({
      kind: 'closed',
      note: 'Espera a que acepte tu mensaje.',
    });
    expect(composerMode(status({ can_post: false, reason: 'blocked' }))).toMatchObject({
      unblock: true,
    });
  });

  it('never tells the sender they were declined', () => {
    expect(composerMode(status({ can_post: false, reason: 'declined' }))).toEqual(
      composerMode(status({ can_post: false, reason: 'closed' })),
    );
  });

  it('previews requests on one short line', () => {
    expect(requestPreview(row({}))).toBe('Quiere escribirte');
    expect(requestPreview(row({ last_body: 'hola\n\nqué tal' }))).toBe('hola qué tal');
    expect(requestPreview(row({ last_body: 'x'.repeat(80) })).length).toBe(60);
  });
});
