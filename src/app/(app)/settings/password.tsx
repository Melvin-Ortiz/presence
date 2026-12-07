import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { changePassword } from '@/features/auth/api';
import { AuthField } from '@/features/auth/AuthField';
import {
  MIN_PASSWORD_LENGTH,
  passwordStrength,
  validateNewPassword,
} from '@/features/auth/validation';
import { toUserMessage } from '@/lib/errors';
import { Button, EmptyState, ErrorText, Icon, Screen, Text } from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { radius, spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

export default function ChangePassword() {
  const t = useTheme();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const strength = passwordStrength(password);
  const barColor = [t.colors.danger, t.colors.warn, t.colors.ok, t.colors.ok][strength.score];
  const checks = [
    {
      ok: password.length >= MIN_PASSWORD_LENGTH,
      label: `Al menos ${MIN_PASSWORD_LENGTH} caracteres`,
    },
    { ok: /\d/.test(password) && /\p{L}/u.test(password), label: 'Letras y números (recomendado)' },
    { ok: password.length > 0 && password === confirm, label: 'Las dos coinciden' },
  ];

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
        body="Seguirás con la sesión abierta en este teléfono. La próxima vez que entres en otro, usa la nueva."
      />
      <AuthField
        label="Nueva contraseña"
        icon="lock-closed-outline"
        value={password}
        onChangeText={(v) => {
          setPassword(v);
          setError(null);
        }}
        password
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="next"
      />
      {password ? (
        <View style={styles.meter} accessible accessibilityLabel={`Seguridad: ${strength.label}`}>
          <View style={styles.bars}>
            {[1, 2, 3].map((n) => (
              <View
                key={n}
                style={[
                  styles.bar,
                  { backgroundColor: strength.score >= n ? barColor : t.colors.border },
                  strength.score === 0 && n === 1 && { backgroundColor: barColor },
                ]}
              />
            ))}
          </View>
          <Text variant="caption" color={barColor}>
            {strength.label}
          </Text>
        </View>
      ) : null}
      <AuthField
        label="Repítela"
        icon="lock-closed-outline"
        value={confirm}
        onChangeText={(v) => {
          setConfirm(v);
          setError(null);
        }}
        password
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="done"
        onSubmitEditing={onSubmit}
      />
      <View
        style={[styles.checks, { backgroundColor: t.colors.surface, borderColor: t.colors.border }]}
      >
        {checks.map((c) => (
          <View
            key={c.label}
            style={styles.check}
            accessible
            accessibilityLabel={`${c.label}: ${c.ok ? 'cumplido' : 'pendiente'}`}
          >
            <Icon
              name={c.ok ? 'checkmark-circle' : 'ellipse-outline'}
              size={18}
              color={c.ok ? t.colors.ok : t.colors.subtle}
            />
            <Text variant="caption" tone={c.ok ? 'default' : 'muted'}>
              {c.label}
            </Text>
          </View>
        ))}
      </View>
      <ErrorText>{error}</ErrorText>
      <Button label="Guardar contraseña" icon="checkmark" onPress={onSubmit} loading={busy} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  meter: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: -spacing.xs },
  bars: { flex: 1, flexDirection: 'row', gap: 4 },
  bar: { flex: 1, height: 5, borderRadius: 3 },
  checks: {
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
  check: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
