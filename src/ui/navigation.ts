import type { NativeStackNavigationOptions } from 'expo-router';

import { useTheme } from './ThemeProvider';

/** Shared header look for every Stack (flat, themed, Inter titles). */
export function useStackOptions(): NativeStackNavigationOptions {
  const t = useTheme();
  return {
    headerBackButtonDisplayMode: 'minimal',
    headerShadowVisible: false,
    headerStyle: { backgroundColor: t.colors.background },
    headerTintColor: t.colors.text,
    headerTitleStyle: { fontFamily: t.typography.subheading.fontFamily, fontSize: 17 },
    contentStyle: { backgroundColor: t.colors.background },
  };
}
