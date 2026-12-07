import { router } from 'expo-router';
import { useState } from 'react';

import { signIn } from '@/features/auth/api';
import { AuthLayout } from '@/features/auth/AuthLayout';
import { validateEmail, validatePassword } from '@/features/auth/validation';
import { toUserMessage } from '@/lib/errors';
import { Button, ErrorText, Field } from '@/ui/components';

export default function SignIn() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit() {
    const invalid = validateEmail(email) ?? validatePassword(password);
    if (invalid) return setError(invalid);
    setError(null);
    setBusy(true);
    try {
      await signIn({ email, password });
      // The root layout switches to the app when the session arrives.
    } catch (e) {
      setError(toUserMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout
      title="Presence"
      subtitle="Comparte tu ubicación y conversa con tu círculo, en tiempo real."
      footer={
        <Button
          variant="ghost"
          label="¿No tienes cuenta? Crear una"
          onPress={() => router.push('/register')}
        />
      }
    >
      <Field
        label="Correo"
        icon="mail-outline"
        placeholder="tu@correo.com"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        textContentType="emailAddress"
        returnKeyType="next"
      />
      <Field
        label="Contraseña"
        icon="lock-closed-outline"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="go"
        onSubmitEditing={onSubmit}
      />
      <ErrorText>{error}</ErrorText>
      <Button label="Entrar" icon="arrow-forward" onPress={onSubmit} loading={busy} />
    </AuthLayout>
  );
}
