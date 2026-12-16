// "Tu recorrido de hoy" (D35): my own history since midnight, drawn on my map. The 7-day history
// is already stored (one point every ~30 s) and only I can read mine (RLS).
import { supabase } from '@/lib/supabase';

/** Coordinates [lng, lat] of my points since `since`, oldest first. */
export async function fetchTrail(userId: string, since: Date): Promise<[number, number][]> {
  const { data, error } = await supabase
    .from('location_history')
    .select('lat, lng')
    .eq('user_id', userId)
    .gte('recorded_at', since.toISOString())
    .order('recorded_at')
    .limit(3000);
  if (error) throw error;
  return (data ?? []).map((p) => [p.lng, p.lat]);
}
