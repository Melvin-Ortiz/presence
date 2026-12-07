export type PublicEnv = {
  supabaseUrl: string;
  supabasePublishableKey: string;
};

/**
 * Validates the public environment. Kept pure so it can be unit tested;
 * `readPublicEnv` below references process.env statically so Expo inlines it.
 */
export function parsePublicEnv(raw: {
  supabaseUrl?: string;
  supabasePublishableKey?: string;
}): { ok: true; env: PublicEnv } | { ok: false; missing: string[] } {
  const missing: string[] = [];
  const supabaseUrl = raw.supabaseUrl?.trim() ?? '';
  const supabasePublishableKey = raw.supabasePublishableKey?.trim() ?? '';
  if (!supabaseUrl) missing.push('EXPO_PUBLIC_SUPABASE_URL');
  if (!supabasePublishableKey) missing.push('EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY');
  if (missing.length > 0) return { ok: false, missing };
  return { ok: true, env: { supabaseUrl, supabasePublishableKey } };
}

export function readPublicEnv() {
  return parsePublicEnv({
    supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL,
    supabasePublishableKey: process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  });
}
