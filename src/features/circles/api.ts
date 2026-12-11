import { queryClient, queryKeys } from '@/lib/query';
import { supabase } from '@/lib/supabase';
import type { Circle, CircleMember } from '@/lib/types';

import { normalizeInviteCode } from './invite-code';
import { track } from '@/lib/telemetry';

const MEMBER_COLUMNS =
  'user_id, role, joined_at, profile:profiles(id, display_name, avatar_url, avatar_emoji, color)';

type CircleWithMembers = Circle & { circle_members: CircleMember[] };

/**
 * My circles, with their members in the same request (RLS only returns circles the caller
 * belongs to). The members seed each circle's members query, so the list and the detail
 * screen need no extra round trip per circle.
 */
export async function fetchMyCircles(): Promise<Circle[]> {
  const { data, error } = await supabase
    .from('circles')
    .select(`id, name, circle_members(${MEMBER_COLUMNS})`)
    .order('created_at')
    .order('joined_at', { referencedTable: 'circle_members' });
  if (error) throw error;
  const rows = data as unknown as CircleWithMembers[];
  for (const c of rows) {
    queryClient.setQueryData(queryKeys.members(c.id), c.circle_members);
  }
  return rows.map(({ id, name }) => ({ id, name }));
}

export async function fetchCircle(circleId: string): Promise<Circle> {
  const { data, error } = await supabase
    .from('circles')
    .select('id, name, created_at, created_by')
    .eq('id', circleId)
    .single();
  if (error) throw error;
  return data;
}

export async function fetchMembers(circleId: string): Promise<CircleMember[]> {
  const { data, error } = await supabase
    .from('circle_members')
    .select(MEMBER_COLUMNS)
    .eq('circle_id', circleId)
    .order('joined_at');
  if (error) throw error;
  return data as unknown as CircleMember[];
}

export async function createCircle(name: string): Promise<string> {
  const { data, error } = await supabase.rpc('create_circle', { name: name.trim() });
  if (error) throw error;
  track('circle_created', { from_friends: false });
  return data as string;
}

export async function createInvite(circleId: string): Promise<string> {
  const { data, error } = await supabase.rpc('create_invite', { circle: circleId });
  if (error) throw error;
  track('invite_created');
  return data as string;
}

export async function joinCircle(code: string): Promise<string> {
  const { data, error } = await supabase.rpc('join_circle', { code: normalizeInviteCode(code) });
  if (error) throw error;
  // A wrong code returns null instead of raising, so the server can count the miss.
  if (!data) throw new Error('invalid_invite');
  track('circle_joined', { method: 'code' });
  return data as string;
}

export async function leaveCircle(circleId: string) {
  const { error } = await supabase.rpc('leave_circle', { circle: circleId });
  if (error) throw error;
}

/** Admins only (enforced by RLS); the database also removes the chat membership. */
export async function removeMember(circleId: string, userId: string) {
  const { error } = await supabase
    .from('circle_members')
    .delete()
    .eq('circle_id', circleId)
    .eq('user_id', userId);
  if (error) throw error;
}

export type ActiveInvite = { code: string; expires_at: string };

/**
 * The newest invite that can still be used (admins only: RLS hides invites from members).
 * Null when every code was used or expired.
 */
export async function fetchActiveInvite(circleId: string): Promise<ActiveInvite | null> {
  const { data, error } = await supabase
    .from('circle_invites')
    .select('code, expires_at')
    .eq('circle_id', circleId)
    .is('used_at', null)
    .gt('expires_at', new Date().toISOString())
    .order('expires_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data;
}

/** Admins only (RLS: circles_update). */
export async function renameCircle(circleId: string, name: string) {
  const { error } = await supabase.from('circles').update({ name: name.trim() }).eq('id', circleId);
  if (error) throw error;
}

/** Admins only (RLS: circles_delete). Members, invites and the circle chat go with it. */
export async function deleteCircle(circleId: string) {
  const { error } = await supabase.from('circles').delete().eq('id', circleId);
  if (error) throw error;
}

/** Admins only, unused codes only (RLS: circle_invites_delete). */
export async function revokeInvite(circleId: string, code: string) {
  const { error } = await supabase
    .from('circle_invites')
    .delete()
    .eq('circle_id', circleId)
    .eq('code', code)
    .is('used_by', null);
  if (error) throw error;
}

/** The circle's own group chat, created with the circle. */
export async function fetchCircleConversation(circleId: string): Promise<string | null> {
  const { data, error } = await supabase
    .from('conversations')
    .select('id')
    .eq('circle_id', circleId)
    .maybeSingle();
  if (error) throw error;
  return data?.id ?? null;
}
