import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { ManufacturerSteps, StatusLight } from '@/features/permissions/components';
import { toUserMessage } from '@/lib/errors';
import { queryKeys } from '@/lib/query';
import { permissionsFor, type PermissionEntry } from '@/permissions/catalog';
import { fixAction, stateLabel, type PermissionState } from '@/permissions/status';
import { currentPlatform, fixPermission } from '@/permissions/system';
import { usePermissions } from '@/permissions/use-permissions';
import { Body, Button, ErrorText, Loading, Screen } from '@/ui/components';
import { colors, spacing } from '@/ui/theme';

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
      <Body muted>
        Se revisan cada vez que vuelves a Presence. Si quitas un permiso desde los Ajustes del
        teléfono, aquí lo verás al regresar.
      </Body>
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
    <View style={styles.card}>
      <Text style={styles.title}>{entry.title}</Text>
      <Body muted>{`${REQUIREMENT_LABEL[entry.requirement]} · ${stateLabel(state)}`}</Body>
      <StatusLight id={entry.id} state={state} />
      {action === 'none' ? null : (
        <>
          <Body>{entry.ifDenied}</Body>
          {entry.how?.[currentPlatform] ? <Body>{entry.how[currentPlatform]}</Body> : null}
          <Button
            label={action === 'settings' ? 'Arreglar en Ajustes' : 'Arreglar'}
            onPress={onFix}
          />
        </>
      )}
      {/* Manufacturer steps cannot be detected from code: always show them for battery. */}
      {entry.id === 'battery' ? <ManufacturerSteps /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  title: { fontSize: 18, fontWeight: '600', color: colors.text },
});
