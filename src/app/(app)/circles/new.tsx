import { useQueryClient } from '@tanstack/react-query';
import { Stack, router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { validateCircleName } from '@/features/auth/validation';
import { useUserId } from '@/features/auth/session';
import { createCircle } from '@/features/circles/api';
import { createCircleWithFriends } from '@/features/friends/api';
import { FriendPicker } from '@/features/friends/FriendPicker';
import { useFriends } from '@/features/friends/hooks';
import { StepsCard } from '@/features/circles/components';
import { toUserMessage } from '@/lib/errors';
import { queryKeys } from '@/lib/query';
import { Button, ErrorText, Field, Screen, Text } from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { HeaderArt, IdentityHeader, useIdentityHeaderOptions } from '@/ui/IdentityHeader';
import { radius, spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

/** Name ideas the person can tap instead of typing; they can still edit the result. */
const IDEAS = ['Familia 🏡', 'Amigos 🎉', 'Pareja ❤️', 'Trabajo 💼', 'Equipo ⚽'];

export default function NewCircle() {
  const t = useTheme();
  const headerOptions = useIdentityHeaderOptions();
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const me = useUserId();
  const friends = useFriends();
  const [picked, setPicked] = useState<string[]>([]);

  async function onSubmit() {
    const invalid = validateCircleName(name);
    if (invalid) return setError(invalid);
    setBusy(true);
    setError(null);
    try {
      const id =
        picked.length > 0
          ? await createCircleWithFriends(name.trim(), me, picked)
          : await createCircle(name.trim());
      haptics.success();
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
      <Stack.Screen options={{ title: '', ...headerOptions }} />
      <IdentityHeader
        art={<HeaderArt name="headerCreate" />}
        bleed={spacing.lg}
        style={styles.header}
      >
        <View style={styles.heroText}>
          <Text variant="title" accessibilityRole="header">
            Nuevo círculo
          </Text>
          <Text tone="muted">Se ven en el mapa y comparten un chat.</Text>
        </View>
      </IdentityHeader>
      <Field
        label="Nombre del círculo"
        icon="pricetag-outline"
        placeholder="Nosotros"
        value={name}
        onChangeText={(v) => {
          setName(v);
          setError(null);
        }}
        maxLength={40}
        returnKeyType="done"
        onSubmitEditing={onSubmit}
        hint={`${name.trim().length}/40`}
      />
      <View style={styles.ideas} accessibilityLabel="Ideas de nombre">
        {IDEAS.map((idea) => {
          const on = name === idea;
          return (
            <Pressable
              key={idea}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              accessibilityLabel={`Usar el nombre ${idea}`}
              onPress={() => {
                haptics.tap();
                setName(idea);
                setError(null);
              }}
              style={({ pressed }) => [
                styles.idea,
                {
                  backgroundColor: on ? t.colors.primarySoft : t.colors.surface,
                  borderColor: on ? t.colors.primary : t.colors.border,
                },
                pressed && styles.pressed,
              ]}
            >
              <Text variant="label" tone={on ? 'primary' : undefined}>
                {idea}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <ErrorText>{error}</ErrorText>
      {friends.data && friends.data.length > 0 ? (
        <FriendPicker
          friends={friends.data}
          picked={picked}
          onToggle={(id) =>
            setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]))
          }
        />
      ) : null}
      <Button
        label={picked.length > 0 ? `Crear e invitar (${picked.length})` : 'Crear círculo'}
        icon="add"
        onPress={onSubmit}
        loading={busy}
      />
      <StepsCard
        title="Qué pasa después"
        steps={[
          'Serás su administrador.',
          'Invitas con un código o a tus amigos.',
          'Quien acepte te verá en el mapa.',
        ]}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { marginTop: -spacing.lg },
  heroText: { gap: spacing.xs, maxWidth: '58%' },
  ideas: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs + 2 },
  idea: {
    paddingHorizontal: spacing.sm + 4,
    minHeight: 36,
    justifyContent: 'center',
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  pressed: { opacity: 0.75 },
});
