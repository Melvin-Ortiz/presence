// Deletes the caller's account: avatar files, then the auth user.
// Every table row cascades from auth.users (profiles -> memberships, locations, own messages,
// ntfy topic). Circles stay for the other members (see migration 20261207010000).
// Auth: the caller's session JWT (verify_jwt stays on). The admin client is used only for
// the caller's own id taken from the verified JWT.
import { withSupabase } from 'npm:@supabase/server@1';

export default {
  fetch: withSupabase({ auth: 'user' }, async (req, ctx) => {
    if (req.method !== 'POST') {
      return new Response('Method not allowed', { status: 405 });
    }
    const userId = ctx.userClaims?.id;
    if (!userId) {
      return Response.json({ error: 'not_authenticated' }, { status: 401 });
    }

    const avatars = ctx.supabaseAdmin.storage.from('avatars');
    const { data: files, error: listError } = await avatars.list(userId);
    if (listError) {
      return Response.json({ error: 'storage_list_failed' }, { status: 500 });
    }
    if (files && files.length > 0) {
      const { error: removeError } = await avatars.remove(files.map((f) => `${userId}/${f.name}`));
      if (removeError) {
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
