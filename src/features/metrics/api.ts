// The internal metrics dashboard (admins only; public.admin_metrics checks it).
import { supabase } from '@/lib/supabase';

export type Metrics = {
  generated_at: string;
  days: number;
  totals: { users: number; dau: number; wau: number; mau: number; new_7d: number; circles: number };
  daily: { day: string; dau: number; new_users: number; errors: number }[];
  retention: { d1: number | null; d7: number | null; d30: number | null };
  funnel: { step: FunnelStep; users: number }[];
  features: { name: string; users: number; events: number }[];
  performance: { metric: string; p50: number; p75: number; samples: number }[];
  realtime: {
    drops: number;
    recoveries: number;
    median_down_ms: number | null;
    people_affected: number;
  };
  errors_by_release: { version: string; errors: number; people: number; crashes: number }[];
  issues: Issue[];
  flags: { key: string; enabled: boolean; rollout: number; variants: string[] }[];
};

export type FunnelStep = 'signup' | 'profile' | 'circle' | 'location' | 'invite' | 'message';

export type Issue = {
  fingerprint: string;
  name: string;
  message: string;
  events: number;
  people: number;
  first_seen: string;
  last_seen: string;
  last_release: string | null;
  status: 'open' | 'resolved' | 'ignored';
};

export const metricsKeys = {
  admin: ['is-admin'] as const,
  metrics: (days: number) => ['metrics', days] as const,
};

export async function amIAdmin(): Promise<boolean> {
  const { data, error } = await supabase.rpc('am_i_admin');
  if (error) throw error;
  return Boolean(data);
}

export async function fetchMetrics(days: number): Promise<Metrics> {
  const { data, error } = await supabase.rpc('admin_metrics', { days });
  if (error) throw error;
  return data as Metrics;
}

export async function setIssueState(fingerprint: string, state: Issue['status']) {
  const { error } = await supabase.rpc('admin_set_issue', { fingerprint, state });
  if (error) throw error;
}

export async function setFlag(key: string, enabled: boolean, rollout: number) {
  const { error } = await supabase.rpc('admin_set_flag', { key, enabled, rollout });
  if (error) throw error;
}

export type AdminUser = {
  id: string;
  display_name: string;
  username: string | null;
  email: string | null;
  created_at: string;
  last_sign_in_at: string | null;
  /** Last day with analytics activity (YYYY-MM-DD); null when none is recorded. */
  last_active: string | null;
  is_admin: boolean;
};

export type AdminUsers = { total: number; users: AdminUser[] };

export const usersKey = ['admin-users'] as const;

export async function fetchAdminUsers(): Promise<AdminUsers> {
  const { data, error } = await supabase.rpc('admin_users', { max_rows: 200, skip: 0 });
  if (error) throw error;
  return data as AdminUsers;
}
