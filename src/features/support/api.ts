import type { ReportCategory, ReportFrequency } from '@/features/about/diagnostics';
import { supabase } from '@/lib/supabase';

import type { SlaState, Ticket, TicketMessage, TicketPriority, TicketStatus } from './model';

export const supportKeys = {
  mine: ['support', 'mine'] as const,
  ticket: (id: string) => ['support', 'ticket', id] as const,
  queue: (state: string) => ['support', 'queue', state] as const,
  staffTicket: (id: string) => ['support', 'staff', id] as const,
  stats: ['support', 'stats'] as const,
};

export async function createTicket(input: {
  category: ReportCategory;
  message: string;
  frequency: ReportFrequency | null;
  device: Record<string, unknown>;
}): Promise<{ id: string; number: number; first_response_due: string }> {
  const { data, error } = await supabase.rpc('create_support_ticket', {
    category: input.category,
    message: input.message.trim(),
    frequency: input.frequency,
    device: input.device,
    channel: 'app',
  });
  if (error) throw error;
  const row = (Array.isArray(data) ? data[0] : data) as
    { id: string; number: number; first_response_due: string } | undefined;
  if (!row) throw new Error('No se pudo crear la consulta');
  return row;
}

const TICKET_COLUMNS =
  'id, number, category, priority, status, subject, created_at, first_response_due, first_response_at, last_activity_at';

export async function fetchMyTickets(): Promise<Ticket[]> {
  const { data, error } = await supabase
    .from('support_tickets')
    .select(TICKET_COLUMNS)
    .order('last_activity_at', { ascending: false })
    .limit(50);
  if (error) throw error;
  return (data ?? []) as Ticket[];
}

export async function fetchMyTicket(
  id: string,
): Promise<{ ticket: Ticket; messages: TicketMessage[] }> {
  const [t, m] = await Promise.all([
    supabase.from('support_tickets').select(TICKET_COLUMNS).eq('id', id).single(),
    supabase
      .from('support_messages')
      .select('id, author, body, created_at')
      .eq('ticket_id', id)
      .order('created_at'),
  ]);
  if (t.error) throw t.error;
  if (m.error) throw m.error;
  return { ticket: t.data as Ticket, messages: (m.data ?? []) as TicketMessage[] };
}

export async function replyToTicket(ticket: string, body: string): Promise<void> {
  const { error } = await supabase.rpc('add_support_message', { ticket, body: body.trim() });
  if (error) throw error;
}

export async function resolveMyTicket(ticket: string): Promise<void> {
  const { error } = await supabase.rpc('resolve_my_ticket', { ticket });
  if (error) throw error;
}

// --- Staff ------------------------------------------------------------------------------------

export type QueueTicket = Ticket & {
  channel: 'app' | 'web';
  sla: SlaState;
  messages: number;
  last_author: 'user' | 'staff' | null;
  name: string;
};

export type StaffTicket = Ticket & {
  channel: 'app' | 'web';
  sla: SlaState;
  name: string | null;
  email: string | null;
  frequency: string | null;
  device: Record<string, unknown>;
  resolution_due: string | null;
};

export async function fetchQueue(state: 'active' | 'open' | 'done'): Promise<QueueTicket[]> {
  const { data, error } = await supabase.rpc('staff_support_queue', { state });
  if (error) throw error;
  return (data ?? []) as QueueTicket[];
}

export async function fetchStaffTicket(
  id: string,
): Promise<{ ticket: StaffTicket; messages: TicketMessage[] }> {
  const { data, error } = await supabase.rpc('staff_get_ticket', { ticket: id });
  if (error) throw error;
  const row = (Array.isArray(data) ? data[0] : data) as
    { info: StaffTicket; messages: TicketMessage[] } | undefined;
  if (!row) throw new Error('No se encontró la consulta');
  return { ticket: row.info, messages: row.messages };
}

export async function updateTicket(
  ticket: string,
  change: { state?: TicketStatus; priority?: TicketPriority },
): Promise<void> {
  const { error } = await supabase.rpc('staff_update_ticket', {
    ticket,
    state: change.state ?? null,
    new_priority: change.priority ?? null,
  });
  if (error) throw error;
}

export type SupportStats = {
  days: number;
  tickets: number;
  open: number;
  breached: number;
  median_first_response_h: number | null;
  median_resolution_h: number | null;
  first_response_within_sla: number | null;
};

export async function fetchSupportStats(): Promise<SupportStats> {
  const { data, error } = await supabase.rpc('staff_support_stats', { days: 30 });
  if (error) throw error;
  return data as SupportStats;
}
