import { useQuery } from '@tanstack/react-query';
import { Redirect, Stack } from 'expo-router';
import { View } from 'react-native';

import {
  amIAdmin,
  fetchAdminUsers,
  metricsKeys,
  usersKey,
  type AdminUser,
} from '@/features/metrics/api';
import { RowDivider, SettingsCard } from '@/features/settings/components';
import { EmptyState, ErrorState, ListRow, Loading, Screen, Skeleton, Text } from '@/ui/components';

const shortDay = (iso: string) =>
  new Date(iso).toLocaleDateString('es', { day: 'numeric', month: 'short', year: 'numeric' });

function subtitle(u: AdminUser): string {
  return [
    u.email,
    `Desde ${shortDay(u.created_at)}`,
    u.last_sign_in_at ? `Última sesión ${shortDay(u.last_sign_in_at)}` : null,
  ]
    .filter(Boolean)
    .join(' · ');
}

/** People with an account. Admins only; the database checks it on every call. */
export default function UsersScreen() {
  const admin = useQuery({ queryKey: metricsKeys.admin, queryFn: amIAdmin });
  const users = useQuery({
    queryKey: usersKey,
    queryFn: fetchAdminUsers,
    enabled: admin.data === true,
  });

  if (admin.isPending) return <Loading />;
  if (!admin.data) return <Redirect href="/settings" />;

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Cuentas' }} />
      {users.isPending ? (
        <Skeleton width="100%" height={240} rounded={16} />
      ) : users.error && !users.data ? (
        <ErrorState error={users.error} onRetry={() => users.refetch()} />
      ) : users.data.users.length === 0 ? (
        <EmptyState illustration="emptyModeration" title="Sin cuentas" body="Aún no hay nadie." />
      ) : (
        <>
          <Text tone="muted">{`${users.data.total} cuentas`}</Text>
          <SettingsCard>
            {users.data.users.map((u, i) => (
              <View key={u.id}>
                {i === 0 ? null : <RowDivider />}
                <ListRow
                  title={`${u.display_name}${u.username ? ` · @${u.username}` : ''}${u.is_admin ? ' · Admin' : ''}`}
                  subtitle={subtitle(u)}
                />
              </View>
            ))}
          </SettingsCard>
        </>
      )}
    </Screen>
  );
}
