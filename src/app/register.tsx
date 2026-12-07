import { router } from 'expo-router';
import { useRef, useState } from 'react';
import type { TextInputInstance } from 'react-native';

import { signUp } from '@/features/auth/api';
import { AuthField } from '@/features/auth/AuthField';
import { AuthLayout, AuthSwitchLink } from '@/features/auth/AuthLayout';
import { registerErrors, type RegisterErrors } from '@/features/auth/form';
import { MAX_DISPLAY_NAME_LENGTH, MIN_PASSWORD_LENGTH } from '@/features/auth/validation';
import { toUserMessage } from '@/lib/errors';
import { Button, ErrorText } from '@/ui/components';

export default function Register() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<RegisterErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const emailRef = useRef<TextInputInstance>(null);
  const passwordRef = useRef<TextInputInstance>(null);
  const confirmRef = useRef<TextInputInstance>(null);

  const edit =
    (key: keyof RegisterErrors, set: (v: string) => void) =>
    (v: string): void => {
      set(v);
      if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
    };

  async function onSubmit() {
    if (busy) return;
    const invalid = registerErrors({ name, email, password, confirm });
    setErrors(invalid ?? {});
    if (invalid) return;
    setServerError(null);
    setBusy(true);
    try {
      await signUp({ email, password, displayName: name });
      // The root layout switches to the app when the session arrives.
    } catch (e) {
      setServerError(toUserMessage(e));
      setBusy(false);
    }
  }

  return (
    <AuthLayout
      back
      title="Crea tu cuenta"
      subtitle="Tu nombre lo verán solo las personas de tus círculos."
      footer={
        <AuthSwitchLink
          question="¿Ya tienes cuenta?"
          action="Inicia sesión"
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/sign-in'))}
        />
      }
    >
      <AuthField
        label="Nombre"
        icon="person-outline"
        placeholder="Cómo te verán en el mapa"
        value={name}
        onChangeText={edit('name', setName)}
        error={errors.name}
        editable={!busy}
        autoComplete="name"
        textContentType="name"
        maxLength={MAX_DISPLAY_NAME_LENGTH}
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => emailRef.current?.focus()}
      />
      <AuthField
        ref={emailRef}
        label="Correo electrónico"
        icon="mail-outline"
        placeholder="tu@correo.com"
        value={email}
        onChangeText={edit('email', setEmail)}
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
        placeholder="Crea una contraseña"
        hint={`Mínimo ${MIN_PASSWORD_LENGTH} caracteres.`}
        password
        value={password}
        onChangeText={edit('password', setPassword)}
        error={errors.password}
        editable={!busy}
        autoCapitalize="none"
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => confirmRef.current?.focus()}
      />
      <AuthField
        ref={confirmRef}
        label="Confirmar contraseña"
        icon="lock-closed-outline"
        placeholder="Repite la contraseña"
        password
        value={confirm}
        onChangeText={edit('confirm', setConfirm)}
        error={errors.confirm}
        editable={!busy}
        autoCapitalize="none"
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="go"
        onSubmitEditing={() => void onSubmit()}
      />
      <ErrorText>{serverError}</ErrorText>
      <Button
        label="Crear cuenta"
        icon="person-add-outline"
        onPress={() => void onSubmit()}
        loading={busy}
      />
    </AuthLayout>
  );
}
