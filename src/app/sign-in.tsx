import { Link } from 'expo-router';
import { useState } from 'react';

import { signIn } from '@/features/auth/api';
import { validateEmail, validatePassword } from '@/features/auth/validation';
import { toUserMessage } from '@/lib/errors';
import { Body, Button, ErrorText, Field, Screen, Title } from '@/ui/components';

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
    <Screen>
      <Title>Presence</Title>
      <Body muted>Comparte tu ubicación y conversa con tu círculo.</Body>
      <Field
        label="Correo"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        textContentType="emailAddress"
      />
      <Field
        label="Contraseña"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="current-password"
        textContentType="password"
      />
      <ErrorText>{error}</ErrorText>
      <Button label="Entrar" onPress={onSubmit} loading={busy} />
      <Link href="/register" style={{ fontSize: 16, padding: 8, textAlign: 'center' }}>
        ¿No tienes cuenta? Crear una
      </Link>
    </Screen>
  );
}
