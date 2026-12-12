import { useQuery, useQueryClient } from '@tanstack/react-query';
import * as ImagePicker from 'expo-image-picker';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { fetchCircle, setCircleEmblem, uploadCirclePhoto } from '@/features/circles/api';
import { CircleEmblem, EmblemPicker } from '@/features/circles/detail';
import { toUserMessage } from '@/lib/errors';
import { queryKeys } from '@/lib/query';
import { ErrorText, Screen, Text } from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { IdentityHeader, useIdentityHeaderOptions } from '@/ui/IdentityHeader';
import { spacing } from '@/ui/theme';

/** Admins: the circle's image (gradient, color or a photo). Everyone in the circle sees it. */
export default function CircleEmblemScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const headerOptions = useIdentityHeaderOptions();
  const queryClient = useQueryClient();
  const circle = useQuery({ queryKey: queryKeys.circle(id), queryFn: () => fetchCircle(id) });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const name = circle.data?.name ?? '';
  const emblem = circle.data?.emblem ?? null;

  async function save(run: () => Promise<string | null>) {
    setBusy(true);
    setError(null);
    try {
      const next = await run();
      await setCircleEmblem(id, next);
      haptics.success();
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.circle(id) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.circles }),
      ]);
    } catch (e) {
      setError(toUserMessage(e));
    } finally {
      setBusy(false);
    }
  }

  async function pickPhoto() {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Sin acceso a tus fotos', 'Permite el acceso en los ajustes del teléfono.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });
    const asset = result.canceled ? null : result.assets[0];
    if (asset) await save(() => uploadCirclePhoto(id, asset));
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: '', ...headerOptions }} />
      <IdentityHeader art={false}>
        <View style={styles.hero}>
          <CircleEmblem id={id} name={name} emblem={emblem} size={96} />
          <Text variant="title" numberOfLines={1}>
            Imagen del círculo
          </Text>
          <Text tone="muted" numberOfLines={1}>
            Todos en {name || 'el círculo'} la verán.
          </Text>
        </View>
      </IdentityHeader>
      <ErrorText>{error}</ErrorText>
      {circle.data ? (
        <EmblemPicker
          id={id}
          name={name}
          value={emblem}
          photoLabel={emblem?.startsWith('p:') ? 'Cambiar foto' : 'Elegir foto'}
          busy={busy}
          onChange={(next) => void save(async () => next)}
          onPhoto={() => void pickPhoto()}
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', gap: spacing.sm, paddingBottom: spacing.md },
});
