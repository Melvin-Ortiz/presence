import { signupAcceptances } from '@/features/legal/model';
import { forgetPushOnSignOut } from '@/features/notifications/push';
import { supabase } from '@/lib/supabase';
import { stopSharingAndForget } from '@/location/lifecycle';
import { track } from '@/lib/telemetry';

export async function signUp(input: { email: string; password: string; displayName: string }) {
  const { error } = await supabase.auth.signUp({
    email: input.email.trim(),
    password: input.password,
    // `legal`: the versions accepted in the form; a database trigger records them with the account.
    options: { data: { display_name: input.displayName.trim(), legal: signupAcceptances() } },
  });
  if (error) throw error;
  track('signup_completed');
}

export async function signIn(input: { email: string; password: string }) {
  const { error } = await supabase.auth.signInWithPassword({
    email: input.email.trim(),
    password: input.password,
  });
  if (error) throw error;
}

export async function signOut() {
  // Needs the session, so before signing out: this phone stops getting this account's alerts.
  await forgetPushOnSignOut();
  await stopSharingAndForget();
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

/** Changes the signed-in person's password (Supabase keeps the current session). */
export async function changePassword(password: string) {
  const { error } = await supabase.auth.updateUser({ password });
  if (error) throw error;
}

export async function currentEmail(): Promise<string | null> {
  const { data } = await supabase.auth.getUser();
  return data.user?.email ?? null;
}
