import { useQuery } from '@tanstack/react-query';
import { Redirect, router } from 'expo-router';
import { Pressable, StyleSheet, Text } from 'react-native';

import { fetchMyCircles } from '@/features/circles/api';
import { PermissionBanner } from '@/features/permissions/components';
import { toUserMessage } from '@/lib/errors';
import { queryKeys } from '@/lib/query';
import { isOnboardingDone } from '@/permissions/onboarding';
import { Body, Button, ErrorText, Loading, Screen } from '@/ui/components';
import { colors, spacing } from '@/ui/theme';

export default function Home() {
  if (!isOnboardingDone()) return <Redirect href="/onboarding" />;
  return <CircleList />;
}

function CircleList() {
  const circles = useQuery({ queryKey: queryKeys.circles, queryFn: fetchMyCircles });

  if (circles.isPending) return <Loading />;

  return (
    <Screen>
      <PermissionBanner />
      {circles.error ? <ErrorText>{toUserMessage(circles.error)}</ErrorText> : null}
      {circles.data?.length === 0 ? (
        <Body muted>
          Aún no estás en ningún círculo. Crea uno e invita a quien quieras, o únete con el código
          que te compartieron.
        </Body>
      ) : null}
      {circles.data?.map((circle) => (
        <Pressable
          key={circle.id}
          accessibilityRole="button"
          accessibilityLabel={`Abrir círculo ${circle.name}`}
          onPress={() => router.push({ pathname: '/circles/[id]', params: { id: circle.id } })}
          style={({ pressed }) => [styles.card, pressed && styles.pressed]}
        >
          <Text style={styles.cardTitle}>{circle.name}</Text>
        </Pressable>
      ))}
      <Button label="Crear círculo" onPress={() => router.push('/circles/new')} />
      <Button
        label="Unirme con un código"
        variant="secondary"
        onPress={() => router.push('/circles/join')}
      />
      <Button label="Ajustes" variant="secondary" onPress={() => router.push('/settings')} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: spacing.md,
    borderRadius: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pressed: { opacity: 0.7 },
  cardTitle: { fontSize: 18, fontWeight: '600', color: colors.text },
});
