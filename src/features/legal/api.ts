// Copyright © 2026 Quisoft One. Todos los derechos reservados.
import type { LegalDocument } from '@/legal/documents';
import { supabase } from '@/lib/supabase';

import type { Acceptance } from './model';

export async function fetchAcceptances(): Promise<Acceptance[]> {
  const { data, error } = await supabase
    .from('legal_acceptances')
    .select('document, version, accepted_at')
    .order('accepted_at', { ascending: false });
  if (error) throw error;
  return data ?? [];
}

/** Records the person's acceptance of these versions (the server stamps the time). */
export async function acceptDocuments(userId: string, docs: readonly LegalDocument[]) {
  const { error } = await supabase.from('legal_acceptances').upsert(
    docs.map((d) => ({ user_id: userId, document: d.slug, version: d.version })),
    { onConflict: 'user_id,document,version', ignoreDuplicates: true },
  );
  if (error) throw error;
}
