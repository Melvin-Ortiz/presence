import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { StyleSheet, useColorScheme } from 'react-native';

import { readThemePreference, saveThemePreference, type ThemePreference } from './preferences';
import { makeTheme, type Theme } from './theme';

export type { ThemePreference };

const ThemeContext = createContext<Theme>(makeTheme('light'));
const PreferenceContext = createContext<{
  preference: ThemePreference;
  setPreference: (p: ThemePreference) => void;
}>({ preference: 'system', setPreference: () => {} });

export function resolveScheme(
  preference: ThemePreference,
  system: string | null | undefined,
): 'light' | 'dark' {
  if (preference === 'light' || preference === 'dark') return preference;
  return system === 'dark' ? 'dark' : 'light';
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const [preference, setState] = useState<ThemePreference>(() => readThemePreference());
  const setPreference = useCallback((p: ThemePreference) => {
    saveThemePreference(p);
    setState(p);
  }, []);
  const scheme = resolveScheme(preference, system);
  const theme = useMemo(() => makeTheme(scheme), [scheme]);
  const pref = useMemo(() => ({ preference, setPreference }), [preference, setPreference]);
  return (
    <PreferenceContext.Provider value={pref}>
      <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>
    </PreferenceContext.Provider>
  );
}

/** The person's choice (Sistema / Claro / Oscuro) and a setter, for Ajustes. */
export function useThemePreference() {
  return useContext(PreferenceContext);
}

export function useTheme(): Theme {
  return useContext(ThemeContext);
}

/**
 * Themed StyleSheet: `const useStyles = makeStyles((t) => ({ ... }))` at module level,
 * then `const styles = useStyles()` inside the component. Recomputed only when the theme changes.
 */
type NamedStyles = Parameters<typeof StyleSheet.create>[0];

export function makeStyles<S extends NamedStyles>(factory: (t: Theme) => S & NamedStyles) {
  const cache = new WeakMap<Theme, Readonly<S>>();
  return function useStyles(): Readonly<S> {
    const theme = useTheme();
    const hit = cache.get(theme);
    if (hit) return hit;
    const styles = StyleSheet.create(factory(theme));
    cache.set(theme, styles);
    return styles;
  };
}
