// Family mode (D37): calls to the database. Every rule is enforced there; a database
// without the family migration answers with errors that these calls turn into "no family".
import { useQuery } from '@tanstack/react-query';

import { normalizeInviteCode } from '@/features/circles/invite-code';
import { forceStillNotice } from '@/features/safety/api';
import { queryClient, queryKeys } from '@/lib/query';
import { supabase } from '@/lib/supabase';
import { track } from '@/lib/telemetry';

import { type FamilyMembership, type FamilyRole, type PauseMinutes } from './rules';

export const familyKey = ['family'] as const;
export const familyCircleKey = (id: string) => ['family-circle', id] as const;
export const pauseRequestsKey = ['family-pause-requests'] as const;

const WAS_RESTRICTED_KEY = 'presence.family_was_restricted.v1';

/** My family roles. Also keeps the forced "still" notice in step with the restriction. */
export async function fetchMyFamily(): Promise<FamilyMembership[]> {
  const { data, error } = await supabase.rpc('my_family');
  if (error) {
    // Before the migration runs the function does not exist: no family.
    if (String(error.message).includes('my_family')) return [];
    throw error;
  }
  const list = (data ?? []) as FamilyMembership[];
  forceStillNotice(
    list.filter((m) => m.family_role === 'child' && m.restricted).map((m) => m.circle_id),
  );
  return list;
}

export function useMyFamily() {
  return useQuery({ queryKey: familyKey, queryFn: fetchMyFamily, staleTime: 60_000 });
}

export function wasRestricted(): boolean {
  return localStorage.getItem(WAS_RESTRICTED_KEY) === '1';
}

export function rememberRestricted(on: boolean): void {
  if (on) localStorage.setItem(WAS_RESTRICTED_KEY, '1');
  else localStorage.removeItem(WAS_RESTRICTED_KEY);
}

export type FamilyCircle = { family: boolean; roles: Record<string, FamilyRole> };

/** Whether a circle is a family circle, and each member's family role. */
export async function fetchFamilyCircle(circleId: string): Promise<FamilyCircle> {
  const circle = await supabase.from('circles').select('kind').eq('id', circleId).maybeSingle();
  if (circle.error || (circle.data as { kind?: string } | null)?.kind !== 'family') {
    return { family: false, roles: {} };
  }
  const { data, error } = await supabase
    .from('circle_members')
    .select('user_id, family_role')
    .eq('circle_id', circleId);
  if (error) throw error;
  const roles: Record<string, FamilyRole> = {};
  for (const r of (data ?? []) as { user_id: string; family_role: FamilyRole | null }[]) {
    if (r.family_role) roles[r.user_id] = r.family_role;
  }
  return { family: true, roles };
}

export function useFamilyCircle(circleId: string | null | undefined) {
  return useQuery({
    queryKey: familyCircleKey(circleId ?? ''),
    queryFn: () => fetchFamilyCircle(circleId as string),
    enabled: !!circleId,
    staleTime: 60_000,
  });
}

export async function createFamilyCircle(name: string): Promise<string> {
  const { data, error } = await supabase.rpc('create_family_circle', { name: name.trim() });
  if (error) throw error;
  track('circle_created', { from_friends: false });
  await queryClient.invalidateQueries({ queryKey: familyKey });
  return data as string;
}

export async function createFamilyInvite(circleId: string, role: FamilyRole): Promise<string> {
  const { data, error } = await supabase.rpc('create_family_invite', {
    circle: circleId,
    as_role: role,
  });
  if (error) throw error;
  track('invite_created');
  return data as string;
}

/** Which role an invite code is for (admins read their circle's invites). */
export async function fetchInviteRole(circleId: string, code: string): Promise<FamilyRole | null> {
  const { data, error } = await supabase
    .from('circle_invites')
    .select('family_role')
    .eq('circle_id', circleId)
    .eq('code', code)
    .maybeSingle();
  if (error) return null;
  return ((data as { family_role?: FamilyRole | null } | null)?.family_role ??
    null) as FamilyRole | null;
}

/** Joins after the person accepted the family screen. */
export async function joinFamilyCircle(code: string): Promise<string> {
  const { data, error } = await supabase.rpc('join_family_circle', {
    code: normalizeInviteCode(code),
    accepted: true,
  });
  if (error) throw error;
  if (!data) throw new Error('invalid_invite');
  track('circle_joined', { method: 'code' });
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: familyKey }),
    queryClient.invalidateQueries({ queryKey: queryKeys.circles }),
  ]);
  return data as string;
}

export async function requestFamilyPause(circleId: string, minutes: PauseMinutes): Promise<void> {
  const { error } = await supabase.rpc('request_family_pause', { circle: circleId, minutes });
  if (error) throw error;
  await queryClient.invalidateQueries({ queryKey: pauseRequestsKey });
}

export type PauseRequest = {
  id: string;
  circle_id: string;
  child_id: string;
  minutes: number;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
  child: { display_name: string | null } | null;
};

/** Requests I can see: mine as a minor, or my minors' as a guardian (last 7 days). */
export async function fetchPauseRequests(): Promise<PauseRequest[]> {
  const since = new Date(Date.now() - 7 * 24 * 3600_000).toISOString();
  const { data, error } = await supabase
    .from('family_pause_requests')
    .select(
      'id, circle_id, child_id, minutes, status, created_at, child:profiles!family_pause_requests_child_id_fkey(display_name)',
    )
    .gt('created_at', since)
    .order('created_at', { ascending: false })
    .limit(50);
  if (error) throw error;
  return (data ?? []) as unknown as PauseRequest[];
}

export async function decideFamilyPause(requestId: string, approve: boolean): Promise<void> {
  const { error } = await supabase.rpc('decide_family_pause', {
    request: requestId,
    approve,
  });
  if (error) throw error;
  await queryClient.invalidateQueries({ queryKey: pauseRequestsKey });
}

/** My guardians when I am a restricted minor (empty otherwise): hiding from or blocking them is closed. */
export async function fetchMyGuardians(list: FamilyMembership[]): Promise<string[]> {
  const circles = list
    .filter((m) => m.family_role === 'child' && m.restricted)
    .map((m) => m.circle_id);
  if (circles.length === 0) return [];
  const { data, error } = await supabase
    .from('circle_members')
    .select('user_id')
    .in('circle_id', circles)
    .eq('family_role', 'guardian');
  if (error) throw error;
  return [...new Set((data ?? []).map((r: { user_id: string }) => r.user_id))];
}

export function useMyGuardians(): string[] {
  const family = useMyFamily();
  const guardians = useQuery({
    queryKey: [
      'family-guardians',
      family.data?.map((m) => `${m.circle_id}:${m.restricted}`).join(),
    ],
    queryFn: () => fetchMyGuardians(family.data ?? []),
    enabled: !!family.data,
    staleTime: 60_000,
  });
  return guardians.data ?? [];
}
