import * as Updates from 'expo-updates';
import { router, usePathname } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { AppState, Linking, Platform, Pressable, StyleSheet, View } from 'react-native';

import { useUserId } from '@/features/auth/session';
import { hasUnseenRelease } from '@/lib/changelog';
import { pushState, pushSupported } from './push';
import { isOnboardingDone } from '@/permissions/onboarding';
import { Button, GlyphIcon, Text } from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';
import { Hero, Sheet } from '@/ui/UpdateSheet';

import { NTFY_APPS } from './ntfy';
import {
  markSetupDone,
  markSetupNever,
  markSetupShown,
  readSetupState,
  shouldShowSetupPrompt,
} from './setup-prompt';

const POINTS = ['Gratis y sin cuenta.', 'Listo en un minuto.', 'Nunca muestra tus mensajes.'];

/**
 * Optional offer to set up ntfy, shown over the map: right after the onboarding and then now and
 * then, never more than once a day (see setup-prompt.ts). It waits for "Novedades" and for a
 * pending update to be dealt with first, so two sheets never stack.
 */
export function NtfySetupSheet() {
  const userId = useUserId();
  const t = useTheme();
  const onMap = usePathname() === '/';
  const { isUpdatePending } = Updates.useUpdates();
  const [visible, setVisible] = useState(false);
  const pending = Updates.isEnabled && isUpdatePending;

  const check = useCallback(() => {
    if (!isOnboardingDone() || hasUnseenRelease()) return;
    // Android with direct alerts needs no second app: ntfy stays an option in Ajustes only.
    if (pushSupported()) return;
    if (!shouldShowSetupPrompt(readSetupState(userId), Date.now())) return;
    // Direct push already works on this phone: there is nothing to set up.
    void pushState(userId).then((s) => {
      if (s === 'on') return;
      markSetupShown(userId);
      setVisible(true);
    });
  }, [userId]);

  // A moment after reaching the map, and each time the app comes back to the front.
  useEffect(() => {
    if (!onMap || pending) return;
    const id = setTimeout(check, 800);
    return () => clearTimeout(id);
  }, [onMap, pending, check]);
  useEffect(() => {
    if (!onMap || pending) return;
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') check();
    });
    return () => sub.remove();
  }, [onMap, pending, check]);

  const close = () => setVisible(false);
  const store = Platform.OS === 'ios' ? NTFY_APPS.ios : NTFY_APPS.android;

  return (
    <Sheet visible={visible} onClose={close}>
      <Hero icon="notifications" overline="Opcional" title="Avisos con la app cerrada" />
      <Text tone="muted" align="center">
        Presence funciona sin esto. Para enterarte de un mensaje cuando no la tienes abierta, usa
        ntfy, una app gratuita aparte.
      </Text>
      <View style={styles.points}>
        {POINTS.map((p) => (
          <View key={p} style={styles.point}>
            <GlyphIcon
              name="checkmark"
              size={14}
              color={t.colors.primary}
              bg={t.colors.primarySoft}
              style={styles.check}
            />
            <Text style={styles.flex}>{p}</Text>
          </View>
        ))}
      </View>
      <View style={styles.actions}>
        <Button
          label="Instalar ntfy"
          icon="download-outline"
          onPress={() => {
            haptics.impact();
            close();
            // The guide first, so coming back from the store lands on the next step.
            router.push('/settings/notifications');
            void Linking.openURL(store.url).catch(() => {});
          }}
        />
        <Button
          label="Ya lo configuré"
          icon="checkmark"
          variant="secondary"
          onPress={() => {
            markSetupDone(userId);
            close();
          }}
        />
        <Button label="Más tarde" variant="ghost" onPress={close} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="No me interesa"
          onPress={() => {
            markSetupNever(userId);
            close();
          }}
          style={styles.never}
        >
          <Text variant="caption" tone="subtle">
            No me interesa
          </Text>
        </Pressable>
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  points: { gap: spacing.sm + 4, paddingTop: spacing.md },
  point: { flexDirection: 'row', gap: spacing.sm + 4, alignItems: 'flex-start' },
  check: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  actions: { gap: spacing.xs, paddingTop: spacing.md },
  never: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
});
