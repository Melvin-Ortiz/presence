import * as Updates from 'expo-updates';
import { router } from 'expo-router';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, SlideInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  hasUnseenRelease,
  LATEST_RELEASE,
  markReleaseSeen,
  releaseDate,
  releaseFromManifest,
  type Release,
} from '@/lib/changelog';
import { dismissUpdateSheet, usePendingUpdate } from '@/lib/app-updates';
import { isOnboardingDone } from '@/permissions/onboarding';
import { LinearGradient } from 'expo-linear-gradient';

import { Button, GlyphIcon, Icon, Text } from './components';
import { haptics } from './haptics';
import { radius, spacing } from './theme';
import { useTheme } from './ThemeProvider';

/** Bottom sheet over a dimmed backdrop, shared by the update dialogs and the ntfy prompt. */
export function Sheet({
  visible,
  onClose,
  children,
}: {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <Animated.View entering={FadeIn.duration(180)} style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Cerrar" />
        <Animated.View
          entering={SlideInDown.duration(240)}
          style={[
            styles.sheet,
            { backgroundColor: t.colors.elevated, paddingBottom: insets.bottom + spacing.md },
            t.shadows.lg,
          ]}
        >
          <View style={[styles.handle, { backgroundColor: t.colors.border }]} />
          {children}
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

export function Hero({
  icon,
  overline,
  title,
}: {
  icon: 'sparkles' | 'rocket' | 'notifications';
  overline: string;
  title: string;
}) {
  const t = useTheme();
  return (
    <View style={styles.hero}>
      <LinearGradient
        colors={t.colors.gradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.heroIcon}
      >
        <Icon name={icon} size={30} color="#FFFFFF" />
      </LinearGradient>
      <Text variant="overline" tone="primary">
        {overline}
      </Text>
      <Text variant="title" align="center" accessibilityRole="header">
        {title}
      </Text>
    </View>
  );
}

/** Checkmark list of the changes of one release. */
export function ChangeList({ release }: { release: Release }) {
  const t = useTheme();
  return (
    <View style={styles.list}>
      {release.changes.map((c) => (
        <View key={c} style={styles.change}>
          <GlyphIcon
            name="checkmark"
            size={14}
            color={t.colors.primary}
            bg={t.colors.primarySoft}
            style={styles.check}
          />
          <Text style={styles.flex}>{c}</Text>
        </View>
      ))}
    </View>
  );
}

/**
 * Only for a release marked `ask` (policy changes, a big change the owner confirmed): what it
 * brings and "Actualizar ahora". "Más tarde" keeps working; the update then applies on its own
 * the next time the person comes back to Presence. Other updates apply without asking
 * (useAutoUpdates).
 */
export function UpdateReadySheet() {
  const { downloadedUpdate } = Updates.useUpdates();
  const { pending, ask } = usePendingUpdate();
  const [dismissed, setDismissed] = useState<string | null>(null);
  const id = downloadedUpdate?.updateId ?? null;
  const visible = pending && ask && id !== dismissed;
  const notes = releaseFromManifest(downloadedUpdate?.manifest);
  const t = useTheme();
  const close = () => {
    setDismissed(id);
    dismissUpdateSheet(id);
  };
  return (
    <Sheet visible={visible} onClose={close}>
      <Hero
        icon="rocket"
        overline="Actualización lista"
        title={notes?.title ?? 'Nueva versión de Presence'}
      />
      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollBody}>
        {notes ? (
          <ChangeList release={notes} />
        ) : (
          <Text tone="muted" align="center">
            Mejoras y correcciones.
          </Text>
        )}
      </ScrollView>
      {/* About updating itself, not one of the changes: apart, and in another style. */}
      <View style={[styles.reassure, { backgroundColor: t.colors.surfaceAlt }]}>
        <Icon name="shield-checkmark-outline" size={16} color={t.colors.primary} />
        <Text variant="caption" tone="muted">
          Tarda segundos y no pierdes nada.
        </Text>
      </View>
      <View style={styles.actions}>
        <Button
          label="Actualizar ahora"
          icon="refresh"
          onPress={() => {
            haptics.impact();
            if (notes) markReleaseSeen(notes);
            void Updates.reloadAsync();
          }}
        />
        <Button label="Más tarde" variant="ghost" onPress={close} />
        <View style={styles.note}>
          <Icon name="time-outline" size={14} color={t.colors.subtle} />
          <Text variant="caption" tone="subtle" style={styles.shrink}>
            Si esperas, se instala sola al volver a Presence.
          </Text>
        </View>
      </View>
    </Sheet>
  );
}

/**
 * "Novedades": once, after the app starts on a release marked `ask`. Other releases are not
 * announced (they are in the version history), so they are marked as seen quietly.
 */
export function WhatsNewSheet() {
  const [visible, setVisible] = useState(() => {
    if (!hasUnseenRelease()) return false;
    if (LATEST_RELEASE.ask !== true) {
      markReleaseSeen();
      return false;
    }
    return isOnboardingDone();
  });
  const close = () => {
    markReleaseSeen();
    setVisible(false);
  };
  return (
    <Sheet visible={visible} onClose={close}>
      <Hero
        icon="sparkles"
        overline={`Novedades · ${releaseDate(LATEST_RELEASE.date)}`}
        title={LATEST_RELEASE.title}
      />
      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollBody}>
        <ChangeList release={LATEST_RELEASE} />
      </ScrollView>
      <View style={styles.actions}>
        <Button label="Entendido" icon="checkmark" onPress={close} />
        <Button
          label="Ver todas las versiones"
          variant="ghost"
          onPress={() => {
            close();
            router.push('/settings/about');
          }}
        />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  shrink: { flexShrink: 1 },
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(8, 11, 24, 0.55)' },
  sheet: {
    maxHeight: '88%',
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
  handle: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, marginBottom: spacing.md },
  hero: { alignItems: 'center', gap: spacing.sm, paddingBottom: spacing.md },
  heroIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  scroll: { flexGrow: 0 },
  scrollBody: { paddingBottom: spacing.sm },
  list: { gap: spacing.sm + 4 },
  change: { flexDirection: 'row', gap: spacing.sm + 4, alignItems: 'flex-start' },
  check: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  reassure: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    gap: 6,
    marginTop: spacing.md,
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  actions: { gap: spacing.xs, paddingTop: spacing.md },
  note: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
});
