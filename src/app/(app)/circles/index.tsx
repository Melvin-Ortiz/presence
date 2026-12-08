import { useQueries, useQuery } from '@tanstack/react-query';
import { Stack, router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, View } from 'react-native';

import { useUserId } from '@/features/auth/session';
import { fetchMembers, fetchMyCircles } from '@/features/circles/api';
import { AvatarStack, CircleEmblem, CirclePrivacy } from '@/features/circles/detail';
import { memberCountLabel } from '@/features/circles/presentation';
import { PermissionBanner } from '@/features/permissions/components';
import { toUserMessage } from '@/lib/errors';
import { queryKeys } from '@/lib/query';
import type { Circle, CircleMember } from '@/lib/types';
import { mix, withAlpha } from '@/ui/color';
import {
  EmptyState,
  ErrorText,
  Icon,
  Screen,
  Skeleton,
  Text,
  type IconName,
} from '@/ui/components';
import { GroundHalo } from '@/ui/Halo';
import { haptics } from '@/ui/haptics';
import { IdentityHeader, useIdentityHeaderOptions } from '@/ui/IdentityHeader';
import { radius, spacing } from '@/ui/theme';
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
      <IdentityHeader art={<CirclesArt />} bleed={spacing.lg} style={styles.header}>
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
          icon="add"
          title="Crear círculo"
          body="Tú lo administras"
          primary
          onPress={() => router.push('/circles/new')}
        />
        <QuickAction
          icon="key"
          title="Unirme"
          body="Con un código"
          onPress={() => router.push('/circles/join')}
        />
      </View>
      {circles.error ? <ErrorText>{toUserMessage(circles.error)}</ErrorText> : null}
      {circles.isPending ? (
        <View style={styles.list}>
          <Skeleton width="100%" height={120} rounded={radius.xl} />
          <Skeleton width="100%" height={120} rounded={radius.xl} />
        </View>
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

/**
 * Header art drawn in code until the generated image arrives (docs/11, 6.2): a glossy sphere
 * with people inside, a ring around it and a small pin on the ground.
 */
function CirclesArt() {
  const t = useTheme();
  const size = 76;
  return (
    <View
      style={styles.art}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <GroundHalo width={150} color={t.colors.primary} style={styles.artGround} />
      <LinearGradient
        colors={[mix(t.colors.gradient[0], '#FFFFFF', 0.15), t.colors.gradient[1]]}
        start={{ x: 0.2, y: 0 }}
        end={{ x: 0.8, y: 1 }}
        style={[
          styles.sphere,
          { width: size, height: size, borderRadius: size / 2, shadowColor: t.colors.primary },
        ]}
      >
        <LinearGradient
          colors={['rgba(255,255,255,0.45)', 'rgba(255,255,255,0)']}
          start={{ x: 0.3, y: 0 }}
          end={{ x: 0.5, y: 0.55 }}
          style={[StyleSheet.absoluteFill, { borderRadius: size / 2 }]}
        />
        <Icon name="people" size={size * 0.46} color="#FFFFFF" />
      </LinearGradient>
      <View
        pointerEvents="none"
        style={[styles.orbit, { borderColor: withAlpha(t.colors.accent, 0.75) }]}
      />
    </View>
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
      <View style={styles.quickTop}>
        <View
          style={[
            styles.quickIcon,
            { backgroundColor: primary ? 'rgba(255,255,255,0.2)' : t.colors.primarySoft },
          ]}
        >
          <Icon name={icon} size={20} color={primary ? '#FFFFFF' : t.colors.primary} />
        </View>
        <Icon name="chevron-forward" size={18} color={primary ? '#FFFFFF' : t.colors.primary} />
      </View>
      <View style={styles.quickFoot}>
        <View style={styles.flex}>
          <Text variant="bodyStrong" color={primary ? '#FFFFFF' : undefined} numberOfLines={1}>
            {title}
          </Text>
          <Text
            variant="caption"
            color={primary ? 'rgba(255,255,255,0.85)' : t.colors.muted}
            numberOfLines={1}
          >
            {body}
          </Text>
        </View>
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
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: t.colors.surface, borderColor: t.colors.border },
        t.scheme === 'light' && t.shadows.md,
        pressed && styles.pressed,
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
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  pressed: { opacity: 0.85, transform: [{ scale: 0.985 }] },
  heroText: { gap: spacing.xs, maxWidth: '58%' },
  countPill: {
    alignSelf: 'flex-start',
    marginTop: spacing.xs,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  art: { width: 150, height: 120, alignItems: 'center', justifyContent: 'center' },
  artGround: { position: 'absolute', bottom: 0 },
  sphere: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
    shadowOpacity: 0.45,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 10 },
    elevation: 10,
  },
  orbit: {
    position: 'absolute',
    width: 124,
    height: 124,
    top: -6,
    borderRadius: 62,
    borderWidth: 3,
    transform: [{ scaleY: 0.3 }, { rotate: '-14deg' }],
  },
  quick: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.lg },
  quickCard: {
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.xl,
    minHeight: 116,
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
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickFoot: { flexDirection: 'row' },
  quickTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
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
