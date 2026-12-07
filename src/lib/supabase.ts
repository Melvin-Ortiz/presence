import 'react-native-url-polyfill/auto';
import 'expo-sqlite/localStorage/install';

import { createClient } from '@supabase/supabase-js';
import { AppState } from 'react-native';

import { readPublicEnv } from '@/config/env';

import { withTimeout } from './fetch-timeout';

const env = readPublicEnv();

/** Missing variables, shown by the root layout instead of a broken login screen. */
export const supabaseConfigMissing: string[] = env.ok ? [] : env.missing;

// With missing configuration the client points nowhere; the UI never reaches it.
export const supabase = createClient(
  env.ok ? env.env.supabaseUrl : 'http://localhost.invalid',
  env.ok ? env.env.supabasePublishableKey : 'missing',
  {
    auth: {
      storage: localStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
    global: { fetch: withTimeout(fetch) },
  },
);

// Refresh the session only while the app is in the foreground (Supabase guidance for RN).
AppState.addEventListener('change', (state) => {
  if (state === 'active') {
    supabase.auth.startAutoRefresh();
  } else {
    supabase.auth.stopAutoRefresh();
  }
});
