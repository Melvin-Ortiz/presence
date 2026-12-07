import { useState } from 'react';

import { signUp } from '@/features/auth/api';
import { AuthLayout } from '@/features/auth/AuthLayout';
import { validateDisplayName, validateEmail, validatePassword } from '@/features/auth/validation';
import { toUserMessage } from '@/lib/errors';
import { Button, ErrorText, Field } from '@/ui/components';

export default function Register() {
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit() {
    const invalid =
      validateDisplayName(displayName) ?? validateEmail(email) ?? validatePassword(password);
    if (invalid) return setError(invalid);
    setError(null);
    setBusy(true);
    try {
      await signUp({ email, password, displayName });
    } catch (e) {
      setError(toUserMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout
      icon="person-add"
      title="Crear cuenta"
      subtitle="Tu nombre lo verán solo las personas de tus círculos."
    >
      <Field
        label="Nombre"
        icon="person-outline"
        placeholder="Cómo te verán en el mapa"
        value={displayName}
        onChangeText={setDisplayName}
        autoComplete="name"
        maxLength={40}
      />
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
      />
      <Field
        label="Contraseña"
        icon="lock-closed-outline"
        hint="Mínimo 8 caracteres."
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="new-password"
        textContentType="newPassword"
      />
      <ErrorText>{error}</ErrorText>
      <Button label="Crear cuenta" icon="checkmark" onPress={onSubmit} loading={busy} />
    </AuthLayout>
  );
}
