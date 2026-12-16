// Family mode (D37): the screen shown before joining a family circle. The database refuses
// the join until the person accepts it here (family_consent_needed).
import { useQueryClient } from '@tanstack/react-query';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { CHILD_RULES, GUARDIAN_RULES, GuardiansSeeList } from '@/features/family/components';
import { joinFamilyCircle } from '@/features/family/api';
import { toUserMessage } from '@/lib/errors';
import { queryKeys } from '@/lib/query';
import { Button, ErrorText, Screen, Text } from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { spacing } from '@/ui/theme';

export default function FamilyJoin() {
  const { code, role } = useLocalSearchParams<{ code?: string; role?: string }>();
  const queryClient = useQueryClient();
  const guardian = role === 'guardian';
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onAccept() {
    if (!code) return;
    setBusy(true);
    setError(null);
    try {
      const id = await joinFamilyCircle(code);
      haptics.success();
      await queryClient.invalidateQueries({ queryKey: queryKeys.circles });
      router.replace({ pathname: '/circles/[id]', params: { id } });
    } catch (e) {
      setError(toUserMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Círculo familiar' }} />
      <View style={styles.head}>
        <Text variant="title" accessibilityRole="header">
          {guardian ? 'Te unes como tutor' : 'Te estás uniendo a un círculo familiar'}
        </Text>
        <Text tone="muted">{guardian ? GUARDIAN_RULES : CHILD_RULES}</Text>
      </View>
      {guardian ? null : <GuardiansSeeList />}
      <ErrorText>{error}</ErrorText>
      <Button
        label={guardian ? 'Unirme como tutor' : 'Entendido, unirme'}
        icon="enter-outline"
        onPress={() => void onAccept()}
        loading={busy}
        disabled={!code}
      />
      <Button label="Ahora no" variant="ghost" onPress={() => router.back()} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { gap: spacing.xs },
});
