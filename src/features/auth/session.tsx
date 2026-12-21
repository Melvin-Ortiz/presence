import { isAuthRetryableFetchError, type Session } from '@supabase/supabase-js';
import { createContext, use, useEffect, useState, type PropsWithChildren } from 'react';

import { queryClient } from '@/lib/query';
import { forgetQueryCache, persistQueryCache, restoreQueryCache } from '@/lib/query-persist';
import { supabase } from '@/lib/supabase';

import { accountChanged } from './account-change';

type SessionState = { session: Session | null; isLoading: boolean };

/**
 * The saved session when it could not be renewed for lack of connection. Without it, opening
 * the app offline an hour after the last use would show the sign-in screen. Supabase keeps the
 * session and renews it as soon as there is a connection (onAuthStateChange then updates it);
 * a signed-out or revoked session is removed by Supabase and never read here.
 */
function storedSession(): Session | null {
  try {
    const key = (supabase.auth as unknown as { storageKey?: string }).storageKey;
    const raw = key ? localStorage.getItem(key) : null;
    const parsed = raw ? (JSON.parse(raw) as Session | { currentSession?: Session }) : null;
    const session = parsed && 'currentSession' in parsed ? parsed.currentSession : parsed;
    return session && (session as Session).user?.id ? (session as Session) : null;
  } catch {
    return null;
  }
}

// Exported for the design preview (preview/app), which provides a fake signed-in state.
export const SessionContext = createContext<SessionState | null>(null);

export function SessionProvider({ children }: PropsWithChildren) {
  const [state, setState] = useState<SessionState>({ session: null, isLoading: true });

  useEffect(() => {
    let active = true;
    let userId: string | null = null;
    const track = (session: Session | null) => {
      const next = session?.user.id ?? null;
      if (accountChanged(userId, next)) {
        queryClient.clear();
        forgetQueryCache();
      }
      // First time this account shows in this run: its saved circles, map and chats come back
      // at once, so the app opens without connection (query-persist.ts).
      if (next && next !== userId) {
        restoreQueryCache(next);
        persistQueryCache(next);
      }
      if (!next) forgetQueryCache();
      userId = next;
    };
    // Never leave the splash screen up: if storage fails, start signed out.
    supabase.auth
      .getSession()
      .then(
        ({ data, error }) =>
          data.session ?? (isAuthRetryableFetchError(error) ? storedSession() : null),
      )
      .catch(() => storedSession())
      .then((session) => {
        if (!active) return;
        track(session);
        setState({ session, isLoading: false });
      });
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      track(session);
      setState({ session, isLoading: false });
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  return <SessionContext.Provider value={state}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionState {
  const value = use(SessionContext);
  if (!value) throw new Error('useSession must be used inside <SessionProvider>');
  return value;
}

/** For screens inside the protected (app) group, where a session always exists. */
export function useUserId(): string {
  const { session } = useSession();
  if (!session) throw new Error('useUserId used without a session');
  return session.user.id;
}
