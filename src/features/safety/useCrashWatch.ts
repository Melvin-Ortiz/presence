// Opens "¿Estás bien?" as soon as a possible crash is detected while the app is open (D36).
// With the app closed, the notification does it when tapped.
import { router, usePathname } from 'expo-router';
import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';

import { pendingCrash } from './api';

export function useCrashWatch() {
  const path = usePathname();
  const shown = useRef<number | null>(null);
  useEffect(() => {
    const check = () => {
      if (AppState.currentState !== 'active') return;
      const c = pendingCrash();
      if (!c || shown.current === c.at || path === '/crash-check') return;
      shown.current = c.at;
      router.push('/crash-check');
    };
    check();
    const id = setInterval(check, 2_000);
    return () => clearInterval(id);
  }, [path]);
}
