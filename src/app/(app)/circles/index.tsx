import { useQueries, useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, View } from 'react-native';

import { useUserId } from '@/features/auth/session';
import { fetchMembers, fetchMyCircles } from '@/features/circles/api';
import { PermissionBanner } from '@/features/permissions/components';
import { toUserMessage } from '@/lib/errors';
import { queryKeys } from '@/lib/query';
import type { Circle, CircleMember } from '@/lib/types';
import { withAlpha } from '@/ui/color';
import {
  Avatar,
  EmptyState,
  ErrorText,
  Icon,
  Screen,
  Skeleton,
  Text,
  type IconName,
} from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { radius, spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

const STACK = 4;

export default function CircleList() {
  const circles = useQuery({ queryKey: queryKeys.circles, queryFn: fetchMyCircles });
  const list = circles.data ?? [];
  const members = useQueries({
    queries: list.map((c) => ({
      queryKey: queryKeys.members(c.id),
      queryFn: () => fetchMembers(c.id),
    })),
  });

  return (
    <Screen>
      <PermissionBanner />
      <View style={styles.quick}>
        <QuickAction
          icon="add"
          title="Crear círculo"
          body="Invita con un código"
          primary
          onPress={() => router.push('/circles/new')}
        />
        <QuickAction
          icon="key"
          title="Unirme"
          body="Tengo un código"
          onPress={() => router.push('/circles/join')}
        />
      </View>
      {circles.error ? <ErrorText>{toUserMessage(circles.error)}</ErrorText> : null}
      {circles.isPending ? (
        <View style={styles.list}>
          <Skeleton width="100%" height={92} rounded={radius.lg} />
          <Skeleton width="100%" height={92} rounded={radius.lg} />
        </View>
      ) : list.length === 0 ? (
        <EmptyState
          icon="people-circle-outline"
          illustration="emptyCircles"
          title="Aún no estás en ningún círculo"
          body="Crea uno e invita a quien quieras, o únete con el código que te compartieron."
        />
      ) : (
        <View style={styles.list}>
          <Text variant="overline" tone="subtle" style={styles.overline}>
            {list.length === 1 ? 'Tu círculo' : `Tus ${list.length} círculos`}
          </Text>
          {list.map((circle, i) => (
            <CircleCard
              key={circle.id}
              circle={circle}
              members={members[i]?.data}
              loading={members[i]?.isPending ?? true}
            />
          ))}
        </View>
      )}
    </Screen>
  );
}

function QuickAction({
  icon,
  title,
  body,
  primary,
  onPress,
}: {
  icon: IconName;
  title: string;
  body: string;
  primary?: boolean;
  onPress: () => void;
}) {
  const t = useTheme();
  const content = (
    <>
      <View
        style={[
          styles.quickIcon,
          { backgroundColor: primary ? 'rgba(255,255,255,0.2)' : t.colors.primarySoft },
        ]}
      >
        <Icon name={icon} size={20} color={primary ? '#FFFFFF' : t.colors.primary} />
      </View>
      <View>
        <Text variant="bodyStrong" color={primary ? '#FFFFFF' : undefined}>
          {title}
        </Text>
        <Text variant="caption" color={primary ? 'rgba(255,255,255,0.85)' : t.colors.muted}>
          {body}
        </Text>
      </View>
    </>
  );
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={body}
      onPress={() => {
        haptics.tap();
        onPress();
      }}
      style={({ pressed }) => [styles.flex, pressed && styles.pressed]}
    >
      {primary ? (
        <LinearGradient
          colors={t.colors.gradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.quickCard, { shadowColor: t.colors.primary }, styles.quickShadow]}
        >
          {content}
        </LinearGradient>
      ) : (
        <View
          style={[
            styles.quickCard,
            { backgroundColor: t.colors.surface, borderColor: t.colors.border },
            styles.quickBorder,
          ]}
        >
          {content}
        </View>
      )}
    </Pressable>
  );
}

function CircleCard({
  circle,
  members,
  loading,
}: {
  circle: Circle;
  members: CircleMember[] | undefined;
  loading: boolean;
}) {
  const t = useTheme();
  const me = useUserId();
  const people = members ?? [];
  const isAdmin = people.some((m) => m.user_id === me && m.role === 'admin');
  const others = people.filter((m) => m.user_id !== me);
  const shown = people.slice(0, STACK);
  const extra = people.length - shown.length;
  const count = people.length === 1 ? 'Solo tú' : `${people.length} personas`;
  const names =
    others.length === 0
      ? 'Invita a alguien para empezar'
      : others
          .slice(0, 2)
          .map((m) => m.profile?.display_name.split(' ')[0] ?? 'Alguien')
          .join(', ') + (others.length > 2 ? ` y ${others.length - 2} más` : '');
  const accent = people[0]?.profile?.color ?? t.colors.primary;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${circle.name}. ${loading ? '' : `${count}. ${names}`}`}
      accessibilityHint="Abre los miembros y la invitación del círculo"
      onPress={() => {
        haptics.tap();
        router.push({ pathname: '/circles/[id]', params: { id: circle.id } });
      }}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: t.colors.surface, borderColor: t.colors.border },
        t.shadows.md,
        pressed && styles.pressed,
      ]}
    >
      <LinearGradient
        colors={[withAlpha(accent, t.scheme === 'dark' ? 0.22 : 0.13), withAlpha(accent, 0)]}
        start={{ x: 1, y: 0 }}
        end={{ x: 0.3, y: 0.9 }}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />
      <View style={styles.cardTop}>
        <View style={[styles.emblem, { backgroundColor: withAlpha(accent, 0.16) }]}>
          <Icon name="people" size={22} color={accent} />
        </View>
        <View style={styles.flex}>
          <Text variant="subheading" numberOfLines={1}>
            {circle.name}
          </Text>
          {loading ? (
            <Skeleton width={140} height={12} />
          ) : (
            <Text variant="caption" tone="muted" numberOfLines={1}>
              {names}
            </Text>
          )}
        </View>
        {isAdmin ? (
          <View style={[styles.role, { backgroundColor: t.colors.primarySoft }]}>
            <Icon name="shield-checkmark" size={12} color={t.colors.primary} />
            <Text variant="caption" tone="primary">
              Admin
            </Text>
          </View>
        ) : null}
      </View>
      <View style={[styles.cardBottom, { borderTopColor: t.colors.border }]}>
        {loading ? (
          <Skeleton width={120} height={36} rounded={18} />
        ) : (
          <View style={styles.stack}>
            {shown.map((m, i) => (
              <View
                key={m.user_id}
                style={[
                  styles.stackItem,
                  { zIndex: STACK - i, borderColor: t.colors.surface },
                  i > 0 && styles.overlap,
                ]}
              >
                <Avatar
                  name={m.profile?.display_name ?? '?'}
                  url={m.profile?.avatar_url ?? null}
                  emoji={m.profile?.avatar_emoji}
                  color={m.profile?.color ?? t.colors.primary}
                  size={34}
                />
              </View>
            ))}
            {extra > 0 ? (
              <View
                style={[
                  styles.stackItem,
                  styles.overlap,
                  styles.more,
                  { backgroundColor: t.colors.surfaceAlt, borderColor: t.colors.surface },
                ]}
              >
                <Text variant="caption" tone="muted">
                  +{extra}
                </Text>
              </View>
            ) : null}
            {others.length === 0 ? (
              <View
                style={[
                  styles.stackItem,
                  styles.overlap,
                  styles.invite,
                  { borderColor: withAlpha(t.colors.primary, 0.55) },
                ]}
              >
                <Icon name="person-add" size={15} color={t.colors.primary} />
              </View>
            ) : null}
          </View>
        )}
        <View style={styles.meta}>
          <Text variant="caption" tone="muted">
            {loading ? '…' : count}
          </Text>
          <Icon name="chevron-forward" size={18} color={t.colors.subtle} />
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  pressed: { opacity: 0.85, transform: [{ scale: 0.985 }] },
  quick: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  quickCard: {
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.lg,
    minHeight: 112,
    justifyContent: 'space-between',
  },
  quickShadow: {
    shadowOpacity: 0.3,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  quickBorder: { borderWidth: StyleSheet.hairlineWidth },
  quickIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: { gap: spacing.sm + 2 },
  overline: { marginLeft: spacing.xs, marginTop: spacing.xs },
  card: {
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.xl,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm + 4 },
  emblem: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
  },
  role: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  cardBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.sm + 4,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  invite: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderStyle: 'dashed',
  },
  stack: { flexDirection: 'row', alignItems: 'center' },
  stackItem: { borderWidth: 2, borderRadius: 20 },
  overlap: { marginLeft: -10 },
  more: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center' },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 4 },
});
