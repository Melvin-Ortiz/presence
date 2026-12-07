import { supabase } from '@/lib/supabase';
import { stopSharingAndForget } from '@/location/lifecycle';

/** Deletes the account server-side (Edge Function `delete-account`), then the local session. */
export async function deleteAccount() {
  const { error } = await supabase.functions.invoke('delete-account', { method: 'POST' });
  if (error) throw error;
  await stopSharingAndForget();
  await supabase.auth.signOut({ scope: 'local' });
}
