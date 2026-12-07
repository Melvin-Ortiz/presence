import { router } from 'expo-router';
import { useRef, useState } from 'react';
import type { TextInputInstance } from 'react-native';

import { signIn } from '@/features/auth/api';
import { AuthField } from '@/features/auth/AuthField';
import { AuthLayout, AuthSwitchLink } from '@/features/auth/AuthLayout';
import { signInErrors, type SignInErrors } from '@/features/auth/form';
import { toUserMessage } from '@/lib/errors';
import { Button, ErrorText } from '@/ui/components';

export default function SignIn() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<SignInErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const passwordRef = useRef<TextInputInstance>(null);

  async function onSubmit() {
    if (busy) return;
    const invalid = signInErrors(email, password);
    setErrors(invalid ?? {});
    if (invalid) return;
    setServerError(null);
    setBusy(true);
    try {
      await signIn({ email, password });
      // The root layout switches to the app when the session arrives.
    } catch (e) {
      setServerError(toUserMessage(e));
      setBusy(false);
    }
  }

  return (
    <AuthLayout
      title="Bienvenido de nuevo"
      subtitle="Inicia sesión para continuar en Presence."
      footer={
        <AuthSwitchLink
          question="¿No tienes cuenta?"
          action="Crear una"
          onPress={() => router.push('/register')}
        />
      }
    >
      <AuthField
        label="Correo electrónico"
        icon="mail-outline"
        placeholder="tu@correo.com"
        value={email}
        onChangeText={(v) => {
          setEmail(v);
          if (errors.email) setErrors((e) => ({ ...e, email: undefined }));
        }}
        error={errors.email}
        editable={!busy}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        textContentType="emailAddress"
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => passwordRef.current?.focus()}
      />
      <AuthField
        ref={passwordRef}
        label="Contraseña"
        icon="lock-closed-outline"
        placeholder="Tu contraseña"
        password
        value={password}
        onChangeText={(v) => {
          setPassword(v);
          if (errors.password) setErrors((e) => ({ ...e, password: undefined }));
        }}
        error={errors.password}
        editable={!busy}
        autoCapitalize="none"
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="go"
        onSubmitEditing={() => void onSubmit()}
      />
      <ErrorText>{serverError}</ErrorText>
      <Button label="Entrar" icon="arrow-forward" onPress={() => void onSubmit()} loading={busy} />
    </AuthLayout>
  );
}
