import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { PermissionExplainer, StatusLight } from '@/features/permissions/components';
import { toUserMessage } from '@/lib/errors';
import { queryKeys } from '@/lib/query';
import { PERMISSIONS, permissionsFor, type PermissionId } from '@/permissions/catalog';
import { askToEnableLocation, locationServicesEnabled } from '@/location/services';
import { markOnboardingDone } from '@/permissions/onboarding';
import { pendingSteps, type Snapshot } from '@/permissions/status';
import { currentPlatform, fixPermission, readSnapshot } from '@/permissions/system';
import { usePermissions } from '@/permissions/use-permissions';
import { Body, Button, ErrorText, Loading, Screen, Title } from '@/ui/components';
import { colors, spacing } from '@/ui/theme';

export default function Onboarding() {
  const permissions = usePermissions();
  if (permissions.isPending) return <Loading />;
  // If reading fails (very unlikely), still walk every step: each one re-reads before acting.
  const initial = permissions.data ?? {};
  return <OnboardingFlow initialSnapshot={initial} />;
}

function OnboardingFlow({ initialSnapshot }: { initialSnapshot: Snapshot }) {
  const queryClient = useQueryClient();
  // Frozen at the start so the step count does not jump while permissions change.
  const [steps] = useState<PermissionId[]>(() => pendingSteps(currentPlatform, initialSnapshot));
  const [index, setIndex] = useState(0);
  const [snapshot, setSnapshot] = useState(initialSnapshot);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function advance(fresh: Snapshot) {
    setSnapshot(fresh);
    queryClient.setQueryData(queryKeys.permissions, fresh);
    // Skip later steps that an earlier dialog already granted (e.g. "Precisa" chosen in step 1).
    let next = index + 1;
    while (next < steps.length && fresh[steps[next]] === 'granted') next++;
    setIndex(next);
  }

  async function onContinue() {
    const id = steps[index];
    setBusy(true);
    setError(null);
    try {
      await fixPermission(id, await readSnapshot());
      await advance(await readSnapshot());
    } catch (e) {
      setError(toUserMessage(e));
    } finally {
      setBusy(false);
    }
  }

  async function onSkip() {
    setError(null);
    await advance(await readSnapshot().catch(() => snapshot));
  }

  async function onFinish() {
    markOnboardingDone();
    // Permissions are useless with the phone's location switch off (docs/03).
    if (!(await locationServicesEnabled())) await askToEnableLocation().catch(() => false);
    void queryClient.invalidateQueries({ queryKey: queryKeys.locationServices });
    router.replace('/');
  }

  if (index >= steps.length) {
    return (
      <Screen>
        <Title>Listo</Title>
        <Body>
          Así quedaron tus permisos. Puedes cambiarlos cuando quieras en Ajustes &gt; Estado de
          permisos.
        </Body>
        {permissionsFor(currentPlatform).map((p) => (
          <View key={p.id} style={styles.row}>
            <Text style={styles.rowTitle}>{p.title}</Text>
            <StatusLight id={p.id} state={snapshot[p.id]} />
          </View>
        ))}
        <Body>
          Para recibir avisos de mensajes con la app cerrada, configura ntfy en Ajustes &gt; Avisos
          de mensajes.
        </Body>
        <Button label="Empezar" onPress={() => void onFinish()} />
      </Screen>
    );
  }

  const entry = PERMISSIONS[steps[index]];
  return (
    <Screen>
      <Body muted>{`Paso ${index + 1} de ${steps.length}`}</Body>
      <PermissionExplainer entry={entry} />
      <ErrorText>{error}</ErrorText>
      <Button label="Continuar" onPress={onContinue} loading={busy} />
      <Button label="Ahora no" variant="secondary" onPress={onSkip} disabled={busy} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: {
    gap: spacing.xs,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  rowTitle: { fontSize: 16, color: colors.text },
});
