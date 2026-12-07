import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ManufacturerSteps, StatusLight } from '@/features/permissions/components';
import { toUserMessage } from '@/lib/errors';
import { queryKeys } from '@/lib/query';
import { permissionsFor, type PermissionEntry } from '@/permissions/catalog';
import { fixAction, type PermissionState } from '@/permissions/status';
import { currentPlatform, fixPermission } from '@/permissions/system';
import { usePermissions } from '@/permissions/use-permissions';
import { Badge, Button, Card, ErrorText, Loading, Screen, Text } from '@/ui/components';
import { spacing } from '@/ui/theme';

const REQUIREMENT_LABEL = {
  required: 'Obligatorio',
  recommended: 'Recomendado',
  optional: 'Opcional',
} as const;

export default function PermissionStatus() {
  const permissions = usePermissions();
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);

  if (permissions.isPending) return <Loading />;
  const snapshot = permissions.data ?? {};

  async function onFix(entry: PermissionEntry) {
    setError(null);
    try {
      await fixPermission(entry.id, snapshot);
    } catch (e) {
      setError(toUserMessage(e));
    } finally {
      // Dialogs return here directly; Settings returns through the foreground re-check too.
      await queryClient.invalidateQueries({ queryKey: queryKeys.permissions });
    }
  }

  return (
    <Screen>
      <Text tone="muted">
        Se revisan cada vez que vuelves a Presence. Si quitas un permiso desde los Ajustes del
        teléfono, aquí lo verás al regresar.
      </Text>
      {permissions.error ? <ErrorText>{toUserMessage(permissions.error)}</ErrorText> : null}
      <ErrorText>{error}</ErrorText>
      {permissionsFor(currentPlatform).map((entry) => (
        <PermissionRow
          key={entry.id}
          entry={entry}
          state={snapshot[entry.id]}
          onFix={() => onFix(entry)}
        />
      ))}
    </Screen>
  );
}

function PermissionRow({
  entry,
  state,
  onFix,
}: {
  entry: PermissionEntry;
  state: PermissionState | undefined;
  onFix: () => void;
}) {
  const action = fixAction(state);
  return (
    <Card>
      <View style={styles.head}>
        <Text variant="subheading" style={styles.flex}>
          {entry.title}
        </Text>
        <Badge
          label={REQUIREMENT_LABEL[entry.requirement]}
          tone={entry.requirement === 'required' ? 'primary' : 'neutral'}
        />
      </View>
      <StatusLight id={entry.id} state={state} />
      {action === 'none' ? null : (
        <>
          <Text tone="muted">{entry.ifDenied}</Text>
          {entry.how?.[currentPlatform] ? (
            <Text variant="caption" tone="muted">
              {entry.how[currentPlatform]}
            </Text>
          ) : null}
          <Button
            label={action === 'settings' ? 'Arreglar en Ajustes' : 'Arreglar'}
            icon={action === 'settings' ? 'settings-outline' : 'build-outline'}
            size="md"
            onPress={onFix}
          />
        </>
      )}
      {/* Manufacturer steps cannot be detected from code: always show them for battery. */}
      {entry.id === 'battery' ? <ManufacturerSteps /> : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
