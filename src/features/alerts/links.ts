// Live links (D35): a secret link that shows my live location on the website until it expires,
// for someone without the app (a taxi ride, a meeting).
import { SITE_URL } from '@/lib/site';
import { supabase } from '@/lib/supabase';

/** The page that shows a link. The token goes after #, so it never reaches the web server. */
export const LIVE_LINK_PAGE = `${SITE_URL}ver/`;

export function liveLinkUrl(token: string): string {
  return `${LIVE_LINK_PAGE}#${token}`;
}

export async function createLiveLink(minutes: number): Promise<{ url: string; expires: Date }> {
  const { data, error } = await supabase.rpc('create_location_link', { minutes });
  if (error) throw error;
  const row = (Array.isArray(data) ? data[0] : data) as { token: string; expires_at: string };
  return { url: liveLinkUrl(row.token), expires: new Date(row.expires_at) };
}

/** Ends every link of mine at once ("Dejar de compartir enlaces"). */
export async function endLiveLinks(userId: string): Promise<void> {
  const { error } = await supabase.from('location_links').delete().eq('owner_id', userId);
  if (error) throw error;
}
