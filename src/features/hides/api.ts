// Hide my location from one person (D34). They see me "En pausa"; nothing else changes.
import { supabase } from '@/lib/supabase';

export type Hide = { viewer_id: string; until: string };

export const hideKeys = {
  mine: ['location-hides'] as const,
  fromMe: ['hidden-from-me'] as const,
};

/** People I hide from, including ended hides (the caller checks the end). */
export async function fetchMyHides(): Promise<Hide[]> {
  const { data, error } = await supabase.from('location_hides').select('viewer_id, until');
  if (error) throw error;
  return data;
}

/** Hides from `viewer` until an end ('infinity' for no limit), or shows me again with null. */
export async function setLocationHide(viewer: string, until: string | null): Promise<void> {
  const { error } = await supabase.rpc('set_location_hide', { viewer, until });
  if (error) throw error;
}

/** Who hides from me right now and until when: my map shows them "En pausa". */
export async function fetchHiddenFromMe(): Promise<Map<string, string>> {
  const { data, error } = await supabase.rpc('hidden_from_me');
  if (error) throw error;
  const rows = (data ?? []) as { user_id: string; until: string }[];
  return new Map(rows.map((r) => [r.user_id, r.until]));
}
