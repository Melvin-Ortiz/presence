import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { validateCircleName } from '@/features/auth/validation';
import { createCircle } from '@/features/circles/api';
import { StepsCard } from '@/features/circles/components';
import { toUserMessage } from '@/lib/errors';
import { queryKeys } from '@/lib/query';
import { Button, EmptyState, ErrorText, Field, Screen, Text } from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { radius, spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

/** Name ideas the person can tap instead of typing; they can still edit the result. */
const IDEAS = ['Familia 🏡', 'Amigos 🎉', 'Pareja ❤️', 'Trabajo 💼', 'Equipo ⚽'];

export default function NewCircle() {
  const t = useTheme();
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit() {
    const invalid = validateCircleName(name);
    if (invalid) return setError(invalid);
    setBusy(true);
    setError(null);
    try {
      const id = await createCircle(name.trim());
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
      <EmptyState
        icon="people"
        title="Nuevo círculo"
        body="Las personas de un círculo ven la ubicación de las demás y tienen un chat en grupo."
      />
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
      <Button label="Crear círculo" icon="add" onPress={onSubmit} loading={busy} />
      <StepsCard
        title="Qué pasa después"
        steps={[
          'Serás la persona administradora del círculo.',
          'Compartes un código de invitación de un solo uso.',
          'Quien entre verá tu ubicación en el mapa y tendrá el chat del grupo.',
        ]}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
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
