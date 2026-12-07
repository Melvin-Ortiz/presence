import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { fetchMyCircles } from '@/features/circles/api';
import { PermissionBanner } from '@/features/permissions/components';
import { toUserMessage } from '@/lib/errors';
import { queryKeys } from '@/lib/query';
import {
  Button,
  EmptyState,
  ErrorText,
  Icon,
  ListRow,
  Screen,
  Section,
  Skeleton,
  Divider,
} from '@/ui/components';
import { spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

export default function CircleList() {
  const t = useTheme();
  const circles = useQuery({ queryKey: queryKeys.circles, queryFn: fetchMyCircles });
  const list = circles.data ?? [];

  return (
    <Screen>
      <PermissionBanner />
      {circles.error ? <ErrorText>{toUserMessage(circles.error)}</ErrorText> : null}
      {circles.isPending ? (
        <View style={styles.skeletons}>
          <Skeleton width="100%" height={60} rounded={16} />
          <Skeleton width="100%" height={60} rounded={16} />
        </View>
      ) : list.length === 0 ? (
        <EmptyState
          icon="people-circle-outline"
          title="Aún no estás en ningún círculo"
          body="Crea uno e invita a quien quieras, o únete con el código que te compartieron."
        />
      ) : (
        <Section title="Tus círculos">
          {list.map((circle, i) => (
            <View key={circle.id}>
              {i > 0 ? <Divider inset={60} /> : null}
              <ListRow
                title={circle.name}
                subtitle="Ver miembros e invitar"
                left={
                  <View style={[styles.circleIcon, { backgroundColor: t.colors.primarySoft }]}>
                    <Icon name="people" color={t.colors.primary} />
                  </View>
                }
                onPress={() =>
                  router.push({ pathname: '/circles/[id]', params: { id: circle.id } })
                }
              />
            </View>
          ))}
        </Section>
      )}
      <View style={styles.actions}>
        <Button label="Crear círculo" icon="add" onPress={() => router.push('/circles/new')} />
        <Button
          label="Unirme con un código"
          icon="key-outline"
          variant="secondary"
          onPress={() => router.push('/circles/join')}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  skeletons: { gap: spacing.sm },
  actions: { gap: spacing.sm, marginTop: spacing.sm },
  circleIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
