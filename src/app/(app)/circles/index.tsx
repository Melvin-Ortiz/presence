import { useQueries, useQuery } from '@tanstack/react-query';
import { Stack, router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { useUserId } from '@/features/auth/session';
import { fetchMembers, fetchMyCircles } from '@/features/circles/api';
import { AvatarStack, CircleEmblem, CirclePrivacy } from '@/features/circles/detail';
import { memberCountLabel } from '@/features/circles/presentation';
import { PermissionBanner } from '@/features/permissions/components';
import { toUserMessage } from '@/lib/errors';
import { queryKeys } from '@/lib/query';
import type { Circle, CircleMember } from '@/lib/types';
import { EmptyState, ErrorState, ErrorText, Icon, Screen, Skeleton, Text } from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { HeaderArt, IdentityHeader, useIdentityHeaderOptions } from '@/ui/IdentityHeader';
import { QuickAction } from '@/ui/QuickAction';
import { radius, spacing } from '@/ui/theme';
import { Raised, surfaceBase } from '@/ui/depth';
import { useTheme } from '@/ui/ThemeProvider';

export default function CircleList() {
  const t = useTheme();
  const headerOptions = useIdentityHeaderOptions();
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
      <Stack.Screen options={{ title: '', ...headerOptions }} />
      <IdentityHeader
        art={<HeaderArt name="headerCircles" />}
        bleed={spacing.lg}
        style={styles.header}
      >
        <View style={styles.heroText}>
          <Text variant="title" accessibilityRole="header">
            Mis círculos
          </Text>
          <Text tone="muted">Solo ellos te ven.</Text>
          {list.length > 0 ? (
            <View style={[styles.countPill, { backgroundColor: t.colors.primarySoft }]}>
              <Text variant="label" tone="primary">
                {list.length === 1 ? '1 círculo' : `${list.length} círculos`}
              </Text>
            </View>
          ) : null}
        </View>
      </IdentityHeader>
      <PermissionBanner />
      <View style={styles.quick}>
        <QuickAction
          art="createCircle"
          title="Crear círculo"
          body="Tú lo administras"
          primary
          onPress={() => router.push('/circles/new')}
        />
        <QuickAction
          art="joinCircle"
          title="Unirme"
          body="Con un código"
          onPress={() => router.push('/circles/join')}
        />
      </View>
      {circles.error && circles.data ? <ErrorText>{toUserMessage(circles.error)}</ErrorText> : null}
      {circles.isPending ? (
        <View style={styles.list}>
          <Skeleton width="100%" height={120} rounded={radius.xl} />
          <Skeleton width="100%" height={120} rounded={radius.xl} />
        </View>
      ) : circles.error && !circles.data ? (
        <ErrorState error={circles.error} onRetry={() => circles.refetch()} />
      ) : list.length === 0 ? (
        <EmptyState
          icon="people-circle-outline"
          illustration="emptyCircles"
          title="Aún no tienes círculos"
          body="Crea uno o únete con un código."
        />
      ) : (
        <View style={styles.list}>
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
      <View style={styles.privacy}>
        <CirclePrivacy
          title="Tú decides quién te ve"
          body="Pausa cuando quieras."
          onMore={() => router.push('/settings/privacy')}
        />
      </View>
    </Screen>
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
  const names =
    others.length === 0
      ? 'Invita a alguien'
      : others
          .slice(0, 2)
          .map((m) => m.profile?.display_name.split(' ')[0] ?? 'Alguien')
          .join(', ') + (others.length > 2 ? ` y ${others.length - 2} más` : '');

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${circle.name}. ${loading ? '' : `${memberCountLabel(people.length)}. ${names}`}`}
      onPress={() => {
        haptics.tap();
        router.push({ pathname: '/circles/[id]', params: { id: circle.id } });
      }}
    >
      {({ pressed }) => (
        <Raised radius={radius.xl} base={surfaceBase(t)} pressed={pressed}>
          <View
            style={[
              styles.card,
              { backgroundColor: t.colors.surface, borderColor: t.colors.border },
            ]}
          >
            <View style={styles.cardTop}>
              <CircleEmblem id={circle.id} name={circle.name} size={52} />
              <View style={styles.flex}>
                <Text variant="subheading" numberOfLines={1}>
                  {circle.name}
                </Text>
                {loading ? (
                  <Skeleton width={120} height={12} />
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
                <Skeleton width={120} height={34} rounded={17} />
              ) : (
                <View style={styles.meta}>
                  <AvatarStack members={people} />
                  <Text variant="caption" tone="muted">
                    {memberCountLabel(people.length)}
                  </Text>
                </View>
              )}
              <Icon name="chevron-forward" size={18} color={t.colors.subtle} />
            </View>
          </View>
        </Raised>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  heroText: { gap: spacing.xs, maxWidth: '58%' },
  countPill: {
    alignSelf: 'flex-start',
    marginTop: spacing.xs,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  quick: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.lg },
  header: { marginTop: -spacing.lg },
  list: { gap: spacing.md },
  card: {
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.xl,
    borderWidth: StyleSheet.hairlineWidth,
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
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
  meta: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  privacy: { marginTop: spacing.lg },
});
