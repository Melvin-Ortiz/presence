import { supabase } from '@/lib/supabase';
import { stopSharingAndForget } from '@/location/lifecycle';

/** Deletes the account server-side (Edge Function `delete-account`), then the local session. */
export async function deleteAccount() {
  const { error } = await supabase.functions.invoke('delete-account', { method: 'POST' });
  if (error) throw error;
  await stopSharingAndForget();
  await supabase.auth.signOut({ scope: 'local' });
}

/**
 * "Descargar mis datos": the Edge Function `export-data` writes a JSON copy of everything
 * Presence stores about the caller and returns a signed URL valid for 1 hour.
 */
export async function exportData(): Promise<{ url: string; file: string }> {
  const { data, error } = await supabase.functions.invoke<{ url: string; file: string }>(
    'export-data',
    { method: 'POST' },
  );
  if (error) throw error;
  if (!data?.url) throw new Error('export_failed');
  return data;
}
