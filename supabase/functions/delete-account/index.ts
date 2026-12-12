// Copyright © 2026 Quisoft One. Todos los derechos reservados.
// Deletes the caller's account: their chat photos, voice notes, avatar files and data exports,
// then the auth user.
// Every table row cascades from auth.users (profiles -> memberships, locations, own messages,
// ntfy topic). Circles stay for the other members (see migration 20261207010000).
// Auth: the caller's session JWT (verify_jwt stays on). The admin client is used only for
// the caller's own id taken from the verified JWT.
import { withSupabase } from 'npm:@supabase/server@1';

const REMOVE_BATCH = 500;

export default {
  fetch: withSupabase({ auth: 'user' }, async (req, ctx) => {
    if (req.method !== 'POST') {
      return new Response('Method not allowed', { status: 405 });
    }
    const userId = ctx.userClaims?.id;
    if (!userId) {
      return Response.json({ error: 'not_authenticated' }, { status: 401 });
    }

    // Chat photos are files, not rows: the message rows cascade away with the user, so the
    // paths have to be read first or the photos stay orphaned in storage.
    const { data: photos, error: photosError } = await ctx.supabaseAdmin
      .from('messages')
      .select('payload')
      .eq('sender_id', userId)
      .in('kind', ['image', 'audio', 'video', 'file']);
    if (photosError) {
      return Response.json({ error: 'media_lookup_failed' }, { status: 500 });
    }
    const paths = (photos ?? [])
      .map((m) => (m.payload as { path?: unknown } | null)?.path)
      .filter((p): p is string => typeof p === 'string');
    const media = ctx.supabaseAdmin.storage.from('chat-media');
    for (let i = 0; i < paths.length; i += REMOVE_BATCH) {
      const { error: mediaError } = await media.remove(paths.slice(i, i + REMOVE_BATCH));
      if (mediaError) {
        return Response.json({ error: 'storage_remove_failed' }, { status: 500 });
      }
    }

    const avatars = ctx.supabaseAdmin.storage.from('avatars');
    const { data: files, error: listError } = await avatars.list(userId, { limit: 1000 });
    if (listError) {
      return Response.json({ error: 'storage_list_failed' }, { status: 500 });
    }
    if (files && files.length > 0) {
      const { error: removeError } = await avatars.remove(files.map((f) => `${userId}/${f.name}`));
      if (removeError) {
        return Response.json({ error: 'storage_remove_failed' }, { status: 500 });
      }
    }

    // Copies made with "Descargar mis datos" (export-data).
    const exports = ctx.supabaseAdmin.storage.from('exports');
    const { data: exported, error: exportsListError } = await exports.list(userId, { limit: 100 });
    if (exportsListError) {
      return Response.json({ error: 'storage_list_failed' }, { status: 500 });
    }
    if (exported && exported.length > 0) {
      const { error: exportsError } = await exports.remove(
        exported.map((f) => `${userId}/${f.name}`),
      );
      if (exportsError) {
        return Response.json({ error: 'storage_remove_failed' }, { status: 500 });
      }
    }

    const { error } = await ctx.supabaseAdmin.auth.admin.deleteUser(userId);
    if (error) {
      return Response.json({ error: 'delete_failed' }, { status: 500 });
    }
    return Response.json({ deleted: true });
  }),
};
