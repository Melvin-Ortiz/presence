// Copyright © 2026 Quisoft One. Todos los derechos reservados.
// "Descargar mis datos": gathers everything Presence stores about the caller into one JSON
// file, saves it in the private `exports` bucket under <user id>/ (replacing earlier copies)
// and returns a signed URL valid for 1 hour. Photos and voice notes are listed by path, not
// embedded. delete-account removes the folder with the account.
// Auth: the caller's session JWT (verify_jwt stays on). The admin client only reads rows of
// the caller's own id taken from the verified JWT.
import { withSupabase } from 'npm:@supabase/server@1';

const BUCKET = 'exports';
const URL_TTL_S = 60 * 60;
const PAGE = 1000;

// The admin client of withSupabase's context (service role).
// deno-lint-ignore no-explicit-any
type Admin = any;

/** Every row of a query, in pages (PostgREST caps a response at 1000 rows). */
async function all<T>(
  page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>,
): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await page(from, from + PAGE - 1);
    if (error) throw error;
    rows.push(...(data ?? []));
    if (!data || data.length < PAGE) return rows;
  }
}

async function collect(admin: Admin, userId: string) {
  const one = async (table: string, key = 'user_id') => {
    const { data, error } = await admin.from(table).select('*').eq(key, userId).maybeSingle();
    if (error) throw error;
    return data;
  };
  const many = (table: string, columns = '*', order = 'created_at') =>
    all((from, to) =>
      admin.from(table).select(columns).eq('user_id', userId).order(order).range(from, to),
    );

  const { data: auth, error: authError } = await admin.auth.admin.getUserById(userId);
  if (authError) throw authError;

  return {
    account: {
      id: userId,
      email: auth.user?.email ?? null,
      created_at: auth.user?.created_at ?? null,
      last_sign_in_at: auth.user?.last_sign_in_at ?? null,
    },
    profile: await one('profiles', 'id'),
    notification_settings: await one('notification_settings'),
    // Devices for direct notifications: when they were added, never the token itself.
    push_devices: await many('push_tokens', 'platform, created_at, updated_at'),
    live_location: await one('live_locations'),
    location_history: await many('location_history', '*', 'recorded_at'),
    circles: await many(
      'circle_members',
      'role, joined_at, sharing_paused_until, circle:circles(id, name)',
      'joined_at',
    ),
    invites_created: await all((from, to) =>
      admin
        .from('circle_invites')
        .select('circle_id, code, expires_at, used_at')
        .eq('created_by', userId)
        .order('expires_at')
        .range(from, to),
    ),
    conversations: await all((from, to) =>
      admin
        .from('conversation_members')
        .select('last_read_at, muted, conversation:conversations(id, kind, title, created_at)')
        .eq('user_id', userId)
        .order('conversation_id')
        .range(from, to),
    ),
    messages_sent: await all((from, to) =>
      admin
        .from('messages')
        .select(
          'id, conversation_id, kind, body, payload, reply_to, created_at, edited_at, deleted_at',
        )
        .eq('sender_id', userId)
        .order('created_at')
        .range(from, to),
    ),
    reactions: await many('message_reactions', 'message_id, emoji, created_at'),
    legal_acceptances: await many(
      'legal_acceptances',
      'document, version, accepted_at',
      'accepted_at',
    ),
    privacy_settings: await one('privacy_settings'),
    friendships: await all((from, to) =>
      admin
        .from('friendships')
        .select('requester_id, addressee_id, status, created_at, responded_at')
        .or(`requester_id.eq.${userId},addressee_id.eq.${userId}`)
        .order('created_at')
        .range(from, to),
    ),
    blocks: await all((from, to) =>
      admin
        .from('blocks')
        .select('blocked_id, created_at')
        .eq('blocker_id', userId)
        .order('created_at')
        .range(from, to),
    ),
    // People I hide my location from (D34).
    location_hides: await all((from, to) =>
      admin
        .from('location_hides')
        .select('viewer_id, until, created_at')
        .eq('owner_id', userId)
        .order('created_at')
        .range(from, to),
    ),
    circle_invitations_received: await many('circle_requests', 'circle_id, invited_by, created_at'),
    profile_private: await one('profile_private'),
    account_restrictions: await one('account_restrictions'),
    // Reports I made: never the evidence or who handled them.
    reports_made: await all((from, to) =>
      admin
        .from('reports')
        .select(
          'id, target_user_id, message_id, circle_id, reason, comment, status, resolution, created_at',
        )
        .eq('reporter_id', userId)
        .order('created_at')
        .range(from, to),
    ),
    // Notices about me: what, which rule and why. Internal notes and moderators stay out.
    moderation_notices: await all((from, to) =>
      admin
        .from('moderation_actions')
        .select('id, action, rule, note_to_user, ends_at, created_at, reverted_at')
        .eq('target_user_id', userId)
        .order('created_at')
        .range(from, to),
    ),
    appeals: await many(
      'appeals',
      'action_id, body, status, decision_note, created_at, decided_at',
    ),
    // Usage statistics and error reports (last 90 days; docs/PLAN-DE-EVENTOS.md).
    usage_events: await all((from, to) =>
      admin
        .from('app_events')
        .select('name, props, session_id, app_version, platform, occurred_at')
        .eq('user_id', userId)
        .order('occurred_at')
        .range(from, to),
    ),
    error_reports: await all((from, to) =>
      admin
        .from('client_errors')
        .select('name, message, fatal, source, screen, app_version, platform, occurred_at')
        .eq('user_id', userId)
        .order('occurred_at')
        .range(from, to),
    ),
    // Support tickets with the whole conversation. Staff names are never stored.
    support_tickets: await all((from, to) =>
      admin
        .from('support_tickets')
        .select(
          'number, channel, category, priority, status, subject, frequency, contact_email, device, created_at, first_response_at, resolved_at, closed_at, support_messages(author, body, created_at)',
        )
        .eq('user_id', userId)
        .order('created_at')
        .range(from, to),
    ),
  };
}

export default {
  fetch: withSupabase({ auth: 'user' }, async (req, ctx) => {
    if (req.method !== 'POST') {
      return new Response('Method not allowed', { status: 405 });
    }
    const userId = ctx.userClaims?.id;
    if (!userId) {
      return Response.json({ error: 'not_authenticated' }, { status: 401 });
    }

    let data;
    try {
      data = await collect(ctx.supabaseAdmin, userId);
    } catch {
      return Response.json({ error: 'export_failed' }, { status: 500 });
    }

    const now = new Date();
    const file = {
      format: 'presence-export',
      version: 1,
      generated_at: now.toISOString(),
      owner: 'Presence, un producto de Quisoft One',
      note: 'Fotos, notas de voz, videos y documentos aparecen por su ruta (payload.path); solo las ven los miembros de cada chat.',
      ...data,
    };

    const bucket = ctx.supabaseAdmin.storage.from(BUCKET);
    // One copy per person: earlier exports go first.
    const { data: old } = await bucket.list(userId, { limit: 100 });
    if (old && old.length > 0) {
      await bucket.remove(old.map((f) => `${userId}/${f.name}`));
    }
    const path = `${userId}/presence-datos-${now.toISOString().slice(0, 10)}-${now.getTime()}.json`;
    const { error: uploadError } = await bucket.upload(
      path,
      new Blob([JSON.stringify(file, null, 2)], { type: 'application/json' }),
      { contentType: 'application/json', upsert: true },
    );
    if (uploadError) {
      return Response.json({ error: 'upload_failed' }, { status: 500 });
    }
    const fileName = path.split('/')[1];
    const { data: signed, error: signError } = await bucket.createSignedUrl(path, URL_TTL_S, {
      download: fileName,
    });
    if (signError || !signed) {
      return Response.json({ error: 'sign_failed' }, { status: 500 });
    }
    return Response.json({ url: signed.signedUrl, expires_in: URL_TTL_S, file: fileName });
  }),
};
