// History of a day (D36): points from location_history between two times. RLS decides who
// may read them: the person, and in family mode their guardians (D37).
import { supabase } from '@/lib/supabase';

import type { HistoryPoint } from './rules';

export async function fetchDayHistory(
  userId: string,
  from: Date,
  to: Date,
): Promise<HistoryPoint[]> {
  const { data, error } = await supabase
    .from('location_history')
    .select('lat, lng, recorded_at')
    .eq('user_id', userId)
    .gte('recorded_at', from.toISOString())
    .lt('recorded_at', to.toISOString())
    .order('recorded_at')
    .limit(5000);
  if (error) throw error;
  return data ?? [];
}
