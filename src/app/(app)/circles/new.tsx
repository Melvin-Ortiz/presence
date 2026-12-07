import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';

import { validateCircleName } from '@/features/auth/validation';
import { createCircle } from '@/features/circles/api';
import { toUserMessage } from '@/lib/errors';
import { queryKeys } from '@/lib/query';
import { Button, EmptyState, ErrorText, Field, Screen } from '@/ui/components';

export default function NewCircle() {
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit() {
    const invalid = validateCircleName(name);
    if (invalid) return setError(invalid);
    setBusy(true);
    setError(null);
    try {
      const id = await createCircle(name);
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
        icon="people"
        title="Nuevo círculo"
        body="Las personas de un círculo ven la ubicación de las demás y tienen un chat en grupo."
      />
      <Field
        label="Nombre del círculo"
        icon="pricetag-outline"
        placeholder="Nosotros"
        value={name}
        onChangeText={setName}
        maxLength={40}
      />
      <ErrorText>{error}</ErrorText>
      <Button label="Crear círculo" icon="add" onPress={onSubmit} loading={busy} />
    </Screen>
  );
}
