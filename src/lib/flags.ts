// Feature flags and experiments (public.feature_flags, evaluated by my_flags() with a stable
// bucket per person). Unknown or not yet loaded flags are off.
import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';

import { supabase } from '@/lib/supabase';
import { telemetrySessionId, track } from '@/lib/telemetry';

export type Flag = { key: string; enabled: boolean; variant: string | null };

export const flagKeys = { all: ['flags'] as const };

export async function fetchFlags(): Promise<Flag[]> {
  const { data, error } = await supabase.rpc('my_flags');
  if (error) throw error;
  return (data ?? []) as Flag[];
}

const exposed = new Set<string>();

export function useFlag(key: string): { enabled: boolean; variant: string | null } {
  const flags = useQuery({ queryKey: flagKeys.all, queryFn: fetchFlags, staleTime: 5 * 60_000 });
  const flag = flags.data?.find((f) => f.key === key);
  const enabled = flag?.enabled ?? false;
  const variant = flag?.variant ?? null;

  // Exposure: once per flag per session, only for experiments (flags with variants).
  useEffect(() => {
    if (!enabled || !variant) return;
    const id = `${telemetrySessionId()}:${key}`;
    if (exposed.has(id)) return;
    exposed.add(id);
    track('experiment_exposure', { flag: key, variant });
  }, [enabled, variant, key]);

  return { enabled, variant };
}
