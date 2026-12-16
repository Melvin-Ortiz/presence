import { useQueryClient } from '@tanstack/react-query';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { Stack, router } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { validateCircleName } from '@/features/auth/validation';
import { useUserId } from '@/features/auth/session';
import { createCircle, setCircleEmblem, uploadCirclePhoto } from '@/features/circles/api';
import { CircleEmblem, EmblemPicker } from '@/features/circles/detail';
import { createFamilyCircle } from '@/features/family/api';
import { createCircleWithFriends } from '@/features/friends/api';
import { FriendPicker } from '@/features/friends/FriendPicker';
import { useFriends } from '@/features/friends/hooks';
import { StepsCard } from '@/features/circles/components';
import { toUserMessage } from '@/lib/errors';
import { queryKeys } from '@/lib/query';
import { Button, ErrorText, Field, Screen, SwitchRow, Text } from '@/ui/components';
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
  // Family circle (D37): guardians and minors; friends join it only with a family code.
  const [family, setFamily] = useState(false);
  // The image: a gradient or color (saved as the emblem) or a photo uploaded once created.
  const [emblem, setEmblem] = useState<string | null>(null);
  const [photo, setPhoto] = useState<ImagePicker.ImagePickerAsset | null>(null);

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
    if (asset) {
      setPhoto(asset);
      setEmblem(null);
    }
  }

  async function onSubmit() {
    const invalid = validateCircleName(name);
    if (invalid) return setError(invalid);
    setBusy(true);
    setError(null);
    try {
      const id = family
        ? await createFamilyCircle(name.trim())
        : picked.length > 0
          ? await createCircleWithFriends(name.trim(), me, picked)
          : await createCircle(name.trim());
      // The circle exists even if the image fails; it can be set again from the circle.
      try {
        if (photo) await setCircleEmblem(id, await uploadCirclePhoto(id, photo));
        else if (emblem) await setCircleEmblem(id, emblem);
      } catch {
        // Keep going: the default gradient is shown.
      }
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
      <View style={styles.imageHead}>
        {photo ? (
          <Image source={{ uri: photo.uri }} style={styles.photo} contentFit="cover" />
        ) : (
          <CircleEmblem id="new" name={name.trim() || 'Círculo'} emblem={emblem} size={56} />
        )}
        <View style={styles.flex}>
          <Text variant="bodyStrong">Imagen</Text>
          <Text variant="caption" tone="muted" numberOfLines={1}>
            Un degradado, un color o una foto.
          </Text>
        </View>
      </View>
      <EmblemPicker
        id="new"
        name={name.trim() || 'Círculo'}
        value={photo ? 'photo' : emblem}
        photoLabel={photo ? 'Cambiar foto' : 'Elegir foto'}
        onChange={(next) => {
          setPhoto(null);
          setEmblem(next);
        }}
        onPhoto={() => void pickPhoto()}
      />
      <SwitchRow
        title="Círculo familiar"
        subtitle="Para tutores y menores. El menor sabe qué ven."
        icon="home-outline"
        value={family}
        onValueChange={(v) => {
          setFamily(v);
          setError(null);
        }}
      />
      <ErrorText>{error}</ErrorText>
      {!family && friends.data && friends.data.length > 0 ? (
        <FriendPicker
          friends={friends.data}
          picked={picked}
          onToggle={(id) =>
            setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]))
          }
        />
      ) : null}
      <Button
        label={
          family
            ? 'Crear círculo familiar'
            : picked.length > 0
              ? `Crear e invitar (${picked.length})`
              : 'Crear círculo'
        }
        icon="add"
        onPress={onSubmit}
        loading={busy}
      />
      <StepsCard
        title="Qué pasa después"
        steps={
          family
            ? [
                'Serás su primer tutor.',
                'Invitas con un código de tutor o de menor.',
                'El menor ve qué verán sus tutores antes de unirse.',
              ]
            : [
                'Serás su creador: nombras a los admins.',
                'Invitas con un código o a tus amigos.',
                'Quien acepte te verá en el mapa.',
              ]
        }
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
  flex: { flex: 1 },
  imageHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  photo: { width: 56, height: 56, borderRadius: 18 },
});
