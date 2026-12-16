// Family mode (D37): what the minor's app enforces on top of the database rules.
// - Required permissions: a full screen until they are on (text approved with the owner).
// - At 18: a one-time message that the account is now normal.
import { useQueryClient } from '@tanstack/react-query';
import { usePathname } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PERMISSION_ICONS } from '@/features/onboarding/flow';
import { RowDivider, SettingsCard, SettingsRow } from '@/features/settings/components';
import { toUserMessage } from '@/lib/errors';
import { queryKeys } from '@/lib/query';
import { PERMISSIONS, permissionsFor, type PermissionId } from '@/permissions/catalog';
import { currentPlatform, fixPermission } from '@/permissions/system';
import { usePermissions } from '@/permissions/use-permissions';
import { Button, ErrorText, Text, type IconName } from '@/ui/components';
import { spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

import { rememberRestricted, useMyFamily, wasRestricted } from './api';
import { isRestricted, missingFamilyPermissions, turnedAdult } from './rules';

export function FamilyGate() {
  const family = useMyFamily();
  const permissions = usePermissions();
  const pathname = usePathname();
  const restricted = isRestricted(family.data);

  useEffect(() => {
    if (!family.data) return;
    if (turnedAdult(wasRestricted(), family.data)) {
      Alert.alert(
        'Ya tienes 18 años',
        'Desde ahora decides tú: puedes pausar tu ubicación, ocultarte o salir del círculo familiar cuando quieras.',
      );
    }
    rememberRestricted(restricted);
  }, [family.data, restricted]);

  if (!restricted || !permissions.data || pathname === '/onboarding') return null;
  const available = permissionsFor(currentPlatform).map((p) => p.id);
  const missing = missingFamilyPermissions(permissions.data, available) as PermissionId[];
  if (missing.length === 0) return null;
  return <PermissionsWall missing={missing} />;
}

function PermissionsWall({ missing }: { missing: PermissionId[] }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const permissions = usePermissions();
  const [fixing, setFixing] = useState<PermissionId | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onFix(id: PermissionId) {
    setError(null);
    setFixing(id);
    try {
      await fixPermission(id, permissions.data ?? {});
    } catch (e) {
      setError(toUserMessage(e));
    } finally {
      setFixing(null);
      await queryClient.invalidateQueries({ queryKey: queryKeys.permissions });
    }
  }

  return (
    <View
      style={[StyleSheet.absoluteFill, { backgroundColor: t.colors.background }]}
      accessibilityViewIsModal
    >
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + spacing.lg, paddingBottom: insets.bottom + spacing.lg },
        ]}
      >
        <View style={styles.head}>
          <Text variant="title" accessibilityRole="header">
            Activa estos permisos para seguir
          </Text>
          <Text tone="muted">
            Estás en un círculo familiar: tus tutores necesitan que Presence pueda enviar tu
            ubicación, también con la app cerrada.
          </Text>
        </View>
        <SettingsCard>
          {missing.map((id, i) => (
            <View key={id}>
              {i > 0 ? <RowDivider /> : null}
              <SettingsRow
                icon={`${PERMISSION_ICONS[id]}-outline` as IconName}
                title={PERMISSIONS[id].label}
                subtitle={PERMISSIONS[id].what}
                right={
                  <Button
                    label="Activar"
                    size="sm"
                    fullWidth={false}
                    loading={fixing === id}
                    disabled={fixing != null}
                    onPress={() => void onFix(id)}
                  />
                }
              />
            </View>
          ))}
        </SettingsCard>
        <ErrorText>{error}</ErrorText>
        <Text variant="caption" tone="muted">
          Si un permiso no se activa aquí, búscalo en los ajustes del teléfono, en Presence.
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: spacing.lg, gap: spacing.lg },
  head: { gap: spacing.xs },
});
