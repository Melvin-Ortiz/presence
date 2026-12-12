import { router } from 'expo-router';
import { useRef, useState } from 'react';
import type { TextInputInstance } from 'react-native';

import { signUp } from '@/features/auth/api';
import { AuthField } from '@/features/auth/AuthField';
import { AuthLayout, AuthSwitchLink } from '@/features/auth/AuthLayout';
import { registerErrors, type RegisterErrors } from '@/features/auth/form';
import { ConsentCheck } from '@/features/legal/ConsentCheck';
import { REQUIRED_DOCUMENTS } from '@/legal/documents';
import { MAX_DISPLAY_NAME_LENGTH, MIN_PASSWORD_LENGTH } from '@/features/auth/validation';
import { toUserMessage } from '@/lib/errors';
import { Button, ErrorText } from '@/ui/components';

export default function Register() {
  const [name, setName] = useState('');
  const [birthYear, setBirthYear] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<RegisterErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [consentError, setConsentError] = useState<string | null>(null);
  const yearRef = useRef<TextInputInstance>(null);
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
    const invalid = registerErrors({ name, birthYear, email, password, confirm });
    setErrors(invalid ?? {});
    const consent = accepted ? null : 'Acepta los documentos para crear tu cuenta.';
    setConsentError(consent);
    if (invalid || consent) return;
    setServerError(null);
    setBusy(true);
    try {
      await signUp({ email, password, displayName: name, birthYear: Number(birthYear.trim()) });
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
      subtitle="Solo tus círculos verán tu nombre."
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
        onSubmitEditing={() => yearRef.current?.focus()}
      />
      <AuthField
        ref={yearRef}
        label="Año de nacimiento"
        icon="calendar-outline"
        placeholder="Por ejemplo, 1995"
        hint="Solo tú lo ves."
        value={birthYear}
        onChangeText={edit('birthYear', (v) => setBirthYear(v.replace(/\D/g, '')))}
        error={errors.birthYear}
        editable={!busy}
        keyboardType="number-pad"
        maxLength={4}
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
      <ConsentCheck
        documents={REQUIRED_DOCUMENTS}
        checked={accepted}
        onChange={(v) => {
          setAccepted(v);
          if (v) setConsentError(null);
        }}
        error={consentError}
        disabled={busy}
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
