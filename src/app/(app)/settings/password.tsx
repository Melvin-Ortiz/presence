import { router } from 'expo-router';
import { useState } from 'react';

import { changePassword } from '@/features/auth/api';
import { validateNewPassword } from '@/features/auth/validation';
import { toUserMessage } from '@/lib/errors';
import { Button, EmptyState, ErrorText, Field, Screen } from '@/ui/components';
import { haptics } from '@/ui/haptics';

export default function ChangePassword() {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit() {
    const invalid = validateNewPassword(password, confirm);
    if (invalid) return setError(invalid);
    setBusy(true);
    setError(null);
    try {
      await changePassword(password);
      haptics.success();
      router.back();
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
        title="Cambiar contraseña"
        body="Seguirás con la sesión abierta en este teléfono. Usa al menos 8 caracteres."
      />
      <Field
        label="Nueva contraseña"
        icon="lock-closed-outline"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="new-password"
        textContentType="newPassword"
      />
      <Field
        label="Repítela"
        icon="lock-closed-outline"
        value={confirm}
        onChangeText={setConfirm}
        secureTextEntry
        autoComplete="new-password"
        textContentType="newPassword"
        onSubmitEditing={onSubmit}
      />
      <ErrorText>{error}</ErrorText>
      <Button label="Guardar contraseña" icon="checkmark" onPress={onSubmit} loading={busy} />
    </Screen>
  );
}
