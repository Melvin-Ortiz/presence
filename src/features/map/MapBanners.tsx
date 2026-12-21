import { useQuery } from '@tanstack/react-query';
import * as Updates from 'expo-updates';
import { router } from 'expo-router';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { fetchPauseRequests, pauseRequestsKey, useMyFamily } from '@/features/family/api';
import { isGuardian, isRestricted, minutesLabel } from '@/features/family/rules';
import { usePendingUpdate } from '@/lib/app-updates';
import { useOnline } from '@/lib/network';
import { STATUS_PAGE_URL, useServiceDown } from '@/lib/service-health';
import { Icon, Text, type IconName } from '@/ui/components';
import { FadeInView } from '@/ui/FadeInView';
import { haptics } from '@/ui/haptics';
import { radius, spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

import { pendingLabel } from './presentation';

/**
 * Context notices that live inside the map layout (they push the controls down instead of
 * floating over them). They replace the global offline and update banners on this screen.
 */
export function MapBanners({ pending }: { pending: number }) {
  const online = useOnline();
  const serviceDown = useServiceDown();
  // Only a postponed `ask` update; the rest apply by themselves (useAutoUpdates).
  const update = usePendingUpdate();
  const showOffline = !online || (pending > 0 && !serviceDown);
  // Family mode (D37): the minor always sees that guardians see them; guardians see requests.
  const family = useMyFamily();
  const restricted = isRestricted(family.data);
  const guardian = isGuardian(family.data);
  const requests = useQuery({
    queryKey: pauseRequestsKey,
    queryFn: fetchPauseRequests,
    enabled: guardian,
    refetchInterval: 60_000,
  });
  const ask = guardian ? requests.data?.find((r) => r.status === 'pending') : undefined;
  return (
    <>
      {restricted ? (
        <Notice
          tone="primary"
          icon="eye-outline"
          title="Círculo familiar: tus tutores ven tu ubicación"
          body="Ver qué pueden ver"
          onPress={() => router.push('/family/info')}
        />
      ) : null}
      {ask ? (
        <Notice
          tone="primary"
          icon="hand-left-outline"
          title={`${ask.child?.display_name?.split(' ')[0] ?? 'Tu familiar'} pide pausar su ubicación ${minutesLabel(ask.minutes)}`}
          body="Toca para aprobar o rechazar."
          onPress={() => router.push('/family/requests')}
        />
      ) : null}
      {online && serviceDown ? (
        <Notice
          tone="warn"
          icon="warning-outline"
          title="Presence tiene fallas"
          body={
            pending > 0
              ? `Guardamos ${pendingLabel(pending)}. Toca para ver el estado.`
              : 'Ya lo estamos revisando. Toca para ver el estado.'
          }
          onPress={() => void Linking.openURL(STATUS_PAGE_URL)}
          live
        />
      ) : null}
      {showOffline ? (
        <Notice
          tone="warn"
          icon="cloud-offline-outline"
          title={
            online
              ? `Enviando ${pendingLabel(pending)}`
              : pending > 0
                ? `Sin conexión · ${pendingLabel(pending)}`
                : 'Sin conexión'
          }
          body={
            online
              ? 'Se están subiendo las ubicaciones guardadas sin conexión.'
              : 'Se enviará cuando recuperes la conexión.'
          }
          live
        />
      ) : null}
      {update.pending && update.ask ? (
        <Notice
          tone="primary"
          icon="sparkles-outline"
          title="Nueva versión lista"
          body="Toca para aplicarla. La app se reinicia en un segundo."
          onPress={() => {
            haptics.impact();
            void Updates.reloadAsync();
          }}
        />
      ) : null}
    </>
  );
}

function Notice({
  tone,
  icon,
  title,
  body,
  onPress,
  live,
}: {
  tone: 'warn' | 'primary';
  icon: IconName;
  title: string;
  body: string;
  onPress?: () => void;
  live?: boolean;
}) {
  const t = useTheme();
  const [bg, fg] =
    tone === 'warn' ? [t.colors.warnSoft, t.colors.warn] : [t.colors.primarySoft, t.colors.primary];
  const content = (
    <>
      <View style={[styles.icon, { backgroundColor: t.colors.elevated }]}>
        <Icon name={icon} size={20} color={fg} />
      </View>
      <View style={styles.text}>
        <Text variant="label" color={t.colors.text} numberOfLines={2}>
          {title}
        </Text>
        <Text variant="caption" tone="muted" numberOfLines={2}>
          {body}
        </Text>
      </View>
      {onPress ? <Icon name="chevron-forward" size={18} color={fg} /> : null}
    </>
  );
  return (
    <FadeInView
      duration={200}
      accessibilityRole={onPress ? undefined : 'alert'}
      accessibilityLiveRegion={live ? 'polite' : undefined}
    >
      {onPress ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${title}. ${body}`}
          onPress={onPress}
          style={({ pressed }) => [
            styles.card,
            { backgroundColor: bg, borderColor: fg },
            t.shadows.sm,
            pressed && styles.pressed,
          ]}
        >
          {content}
        </Pressable>
      ) : (
        <View style={[styles.card, { backgroundColor: bg, borderColor: fg }, t.shadows.sm]}>
          {content}
        </View>
      )}
    </FadeInView>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 4,
    paddingVertical: spacing.sm + 2,
    paddingHorizontal: spacing.sm + 4,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
  icon: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, gap: 1 },
  pressed: { opacity: 0.85 },
});
