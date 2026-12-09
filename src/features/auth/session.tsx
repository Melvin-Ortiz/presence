import type { Session } from '@supabase/supabase-js';
import { createContext, use, useEffect, useState, type PropsWithChildren } from 'react';

import { queryClient } from '@/lib/query';
import { supabase } from '@/lib/supabase';

import { accountChanged } from './account-change';

type SessionState = { session: Session | null; isLoading: boolean };

// Exported for the design preview (preview/app), which provides a fake signed-in state.
export const SessionContext = createContext<SessionState | null>(null);

export function SessionProvider({ children }: PropsWithChildren) {
  const [state, setState] = useState<SessionState>({ session: null, isLoading: true });

  useEffect(() => {
    let active = true;
    let userId: string | null = null;
    const track = (session: Session | null) => {
      const next = session?.user.id ?? null;
      if (accountChanged(userId, next)) queryClient.clear();
      userId = next;
    };
    // Never leave the splash screen up: if storage fails, start signed out.
    supabase.auth
      .getSession()
      .then(({ data }) => data.session)
      .catch(() => null)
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
