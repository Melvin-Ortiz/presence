// Pause in one circle only (D33). The pause for everyone lives in the profile (lifecycle.ts).
import { supabase } from '@/lib/supabase';

export type CirclePause = { circle_id: string; name: string; until: string | null };

export const circlePauseKey = (userId: string) => ['circle-pauses', userId] as const;

type Row = { circle_id: string; sharing_paused_until: string | null; circle: { name: string } };

/** My circles with the pause I set in each one, oldest circle first. */
export async function fetchCirclePauses(userId: string): Promise<CirclePause[]> {
  const { data, error } = await supabase
    .from('circle_members')
    .select('circle_id, sharing_paused_until, circle:circles(name, created_at)')
    .eq('user_id', userId)
    .order('joined_at');
  if (error) throw error;
  return (data as unknown as Row[])
    .filter((r) => r.circle)
    .map((r) => ({ circle_id: r.circle_id, name: r.circle.name, until: r.sharing_paused_until }));
}

/** Pauses (until an end, 'infinity' for no limit) or resumes (null) sharing in one circle. */
export async function setCirclePause(circleId: string, until: string | null): Promise<void> {
  const { error } = await supabase.rpc('set_circle_pause', { circle: circleId, until });
  if (error) throw error;
}
