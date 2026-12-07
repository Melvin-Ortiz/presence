import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';

import { joinCircle } from '@/features/circles/api';
import { isValidInviteCode } from '@/features/circles/invite-code';
import { toUserMessage } from '@/lib/errors';
import { queryKeys } from '@/lib/query';
import { Button, EmptyState, ErrorText, Field, Screen } from '@/ui/components';

export default function JoinCircle() {
  const queryClient = useQueryClient();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit() {
    if (!isValidInviteCode(code)) {
      return setError('El código tiene 6 letras o números, por ejemplo ABC 234.');
    }
    setBusy(true);
    setError(null);
    try {
      const id = await joinCircle(code);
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
      <EmptyState
        icon="key"
        title="Únete con un código"
        body="Al unirte, las personas del círculo verán tu ubicación y tú la suya. Los códigos caducan a las 48 horas y sirven una sola vez."
      />
      <Field
        label="Código de invitación"
        icon="keypad-outline"
        placeholder="ABC 234"
        value={code}
        onChangeText={setCode}
        autoCapitalize="characters"
        autoCorrect={false}
        maxLength={9}
      />
      <ErrorText>{error}</ErrorText>
      <Button label="Unirme" icon="enter-outline" onPress={onSubmit} loading={busy} />
    </Screen>
  );
}
