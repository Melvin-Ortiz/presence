import { supabase } from '@/lib/supabase';

import type { ModAction, ReportReason, Restriction } from './model';
import { track } from '@/lib/telemetry';

export const modKeys = {
  isModerator: ['am-i-moderator'] as const,
  restriction: ['my-restriction'] as const,
  notices: ['my-moderation-notices'] as const,
  myReports: ['my-reports'] as const,
  queue: (state: string) => ['mod-queue', state] as const,
  report: (id: string) => ['mod-report', id] as const,
  appeals: ['mod-appeals'] as const,
};

/** Fire-and-forget push to the person affected; a failure never undoes the action. */
function notify(id: string) {
  supabase.functions
    .invoke('notify-social', { method: 'POST', body: { event: 'moderation', id } })
    .catch(() => undefined);
}

export async function reportUser(input: {
  target: string;
  reason: ReportReason;
  comment?: string;
  message?: string | null;
  alsoBlock?: boolean;
}): Promise<string> {
  const { data, error } = await supabase.rpc('report_user', {
    target: input.target,
    reason: input.reason,
    comment: input.comment?.trim() || null,
    message: input.message ?? null,
    also_block: input.alsoBlock ?? false,
  });
  if (error) throw error;
  track('report_submitted', { reason: input.reason, with_message: Boolean(input.message) });
  return data as string;
}

/** Report a circle I belong to. The report goes about its creator; the team sees the circle. */
export async function reportCircle(input: {
  circle: string;
  reason: ReportReason;
  comment?: string;
}): Promise<string> {
  const { data, error } = await supabase.rpc('report_circle', {
    circle: input.circle,
    reason: input.reason,
    comment: input.comment?.trim() || null,
  });
  if (error) throw error;
  track('report_submitted', { reason: input.reason, with_message: false });
  return data as string;
}

export type MyReport = {
  id: string;
  reason: string;
  status: string;
  resolution: string | null;
  created_at: string;
  resolved_at: string | null;
  target_name: string;
};

export async function fetchMyReports(): Promise<MyReport[]> {
  const { data, error } = await supabase.rpc('my_reports');
  if (error) throw error;
  return (data ?? []) as MyReport[];
}

export type Notice = {
  id: string;
  action: string;
  rule: string;
  note_to_user: string;
  ends_at: string | null;
  created_at: string;
  reverted_at: string | null;
  appeal_status: string | null;
  can_appeal: boolean;
};

export async function fetchNotices(): Promise<Notice[]> {
  const { data, error } = await supabase.rpc('my_moderation_notices');
  if (error) throw error;
  return (data ?? []) as Notice[];
}

export async function fetchRestriction(): Promise<Restriction | null> {
  const { data, error } = await supabase
    .from('account_restrictions')
    .select('muted_until, suspended_until')
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function appealAction(action: string, body: string): Promise<string> {
  const { data, error } = await supabase.rpc('appeal_action', { action, body: body.trim() });
  if (error) throw error;
  return data as string;
}

export async function amIModerator(): Promise<boolean> {
  const { data, error } = await supabase.rpc('am_i_moderator');
  if (error) throw error;
  return data === true;
}

// --- Moderators -----------------------------------------------------------------------------

export type QueueItem = {
  id: string;
  reason: string;
  priority: number;
  status: string;
  created_at: string;
  target_user_id: string;
  target_name: string;
  target_username: string | null;
  open_reports: number;
  has_comment: boolean;
  has_evidence: boolean;
  assigned_to_me: boolean;
  circle_id: string | null;
  circle_name: string | null;
};

export async function fetchQueue(state: string): Promise<QueueItem[]> {
  const { data, error } = await supabase.rpc('mod_list_reports', { state });
  if (error) throw error;
  return (data ?? []) as QueueItem[];
}

export type Evidence = { id: string; kind: string; body: string | null; created_at: string };

export type ReportDetail = {
  id: string;
  reason: string;
  comment: string | null;
  evidence: Evidence[];
  priority: number;
  status: string;
  resolution: string | null;
  created_at: string;
  target_user_id: string;
  target_name: string;
  target_username: string | null;
  reporter_name: string | null;
  message_id: string | null;
  prior_actions: number;
  muted_until: string | null;
  suspended_until: string | null;
  circle_id: string | null;
  circle_name: string | null;
};

export async function fetchReport(report: string): Promise<ReportDetail> {
  const { data, error } = await supabase.rpc('mod_get_report', { report });
  if (error) throw error;
  const row = (data as ReportDetail[])[0];
  if (!row) throw new Error('not_found');
  return row;
}

export async function setReportStatus(report: string, state: string, outcome: string | null) {
  const { error } = await supabase.rpc('mod_set_report_status', { report, state, outcome });
  if (error) throw error;
}

export async function takeAction(input: {
  target: string;
  action: ModAction;
  rule: ReportReason;
  noteToUser: string;
  report?: string | null;
  days?: number | null;
  message?: string | null;
  internalNote?: string | null;
}): Promise<string> {
  const { data, error } = await supabase.rpc('mod_take_action', {
    target: input.target,
    action: input.action,
    rule: input.rule,
    note_to_user: input.noteToUser.trim(),
    report: input.report ?? null,
    days: input.days ?? null,
    message: input.message ?? null,
    internal_note: input.internalNote?.trim() || null,
  });
  if (error) throw error;
  notify(data as string);
  return data as string;
}

export type AppealItem = {
  id: string;
  action_id: string;
  action: string;
  rule: string;
  note_to_user: string;
  body: string;
  status: string;
  created_at: string;
  user_id: string;
  user_name: string;
  ends_at: string | null;
};

export async function fetchAppeals(): Promise<AppealItem[]> {
  const { data, error } = await supabase.rpc('mod_list_appeals', { state: 'pending' });
  if (error) throw error;
  return (data ?? []) as AppealItem[];
}

export async function decideAppeal(appeal: string, overturn: boolean, note?: string) {
  const { error } = await supabase.rpc('mod_decide_appeal', {
    appeal,
    overturn,
    note: note?.trim() || null,
  });
  if (error) throw error;
}
