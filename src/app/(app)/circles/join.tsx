import { useQueryClient } from '@tanstack/react-query';
import * as Clipboard from 'expo-clipboard';
import { Stack, router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { joinCircle } from '@/features/circles/api';
import { StepsCard } from '@/features/circles/components';
import { consentRole } from '@/features/family/rules';
import {
  formatInviteCode,
  isValidInviteCode,
  normalizeInviteCode,
} from '@/features/circles/invite-code';
import { toUserMessage } from '@/lib/errors';
import { queryKeys } from '@/lib/query';
import { Button, ErrorText, Field, Icon, Screen, Text } from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { HeaderArt, IdentityHeader, useIdentityHeaderOptions } from '@/ui/IdentityHeader';
import { spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

/** The first invite code inside pasted text, e.g. a whole "Únete a mi círculo…" message. */
function codeFrom(text: string): string | null {
  const words = text.toUpperCase().match(/[A-Z0-9]{3}[\s-]?[A-Z0-9]{3}/g) ?? [];
  const hit = words.find((w) => isValidInviteCode(w));
  return hit ? formatInviteCode(hit) : null;
}

export default function JoinCircle() {
  const t = useTheme();
  const headerOptions = useIdentityHeaderOptions();
  const queryClient = useQueryClient();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const valid = isValidInviteCode(code);
  const typed = normalizeInviteCode(code).length;

  async function onPaste() {
    haptics.tap();
    const text = await Clipboard.getStringAsync().catch(() => '');
    const found = codeFrom(text);
    if (found) {
      setCode(found);
      setError(null);
    } else {
      setError('No encontramos un código en lo que copiaste. Escríbelo a mano.');
    }
  }

  async function onSubmit() {
    if (!valid) {
      return setError('El código tiene 6 letras o números, por ejemplo ABC 234.');
    }
    setBusy(true);
    setError(null);
    try {
      const id = await joinCircle(code);
      haptics.success();
      await queryClient.invalidateQueries({ queryKey: queryKeys.circles });
      router.replace({ pathname: '/circles/[id]', params: { id } });
    } catch (e) {
      // A family invite: show what it means first; that screen joins after "Entendido".
      const role = consentRole(e);
      if (role) {
        router.push({
          pathname: '/family/join',
          params: { code: normalizeInviteCode(code), role },
        });
        return;
      }
      setError(toUserMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: '', ...headerOptions }} />
      <IdentityHeader
        art={<HeaderArt name="headerJoin" />}
        bleed={spacing.lg}
        style={styles.header}
      >
        <View style={styles.heroText}>
          <Text variant="title" accessibilityRole="header">
            Unirme
          </Text>
          <Text tone="muted">Con el código de alguien del círculo. Dura 48 h.</Text>
        </View>
      </IdentityHeader>
      <Field
        label="Código de invitación"
        icon="keypad-outline"
        placeholder="ABC 234"
        value={code}
        onChangeText={(v) => {
          const n = normalizeInviteCode(v);
          setCode(n.length === 6 ? formatInviteCode(n) : v.toUpperCase());
          setError(null);
        }}
        autoCapitalize="characters"
        autoCorrect={false}
        autoComplete="off"
        maxLength={9}
        returnKeyType="go"
        onSubmitEditing={onSubmit}
        style={styles.codeInput}
      />
      <View style={styles.status} accessibilityLiveRegion="polite">
        {valid ? (
          <>
            <Icon name="checkmark-circle" size={16} color={t.colors.ok} />
            <Text variant="caption" tone="ok">
              Código completo
            </Text>
          </>
        ) : (
          <Text variant="caption" tone="subtle">
            {typed}/6 caracteres · sin 0, O, 1 ni I
          </Text>
        )}
      </View>
      <ErrorText>{error}</ErrorText>
      <Button
        label="Unirme"
        icon="enter-outline"
        onPress={onSubmit}
        loading={busy}
        disabled={!valid}
      />
      <Button
        label="Pegar código copiado"
        icon="clipboard-outline"
        variant="secondary"
        onPress={onPaste}
      />
      <StepsCard
        title="Al unirte"
        steps={['Se verán en el mapa.', 'Entras a su chat.', 'Puedes pausar o salir.']}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { marginTop: -spacing.lg },
  heroText: { gap: spacing.xs, maxWidth: '58%' },
  codeInput: { fontSize: 22, letterSpacing: 4 },
  status: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: -spacing.xs },
});
