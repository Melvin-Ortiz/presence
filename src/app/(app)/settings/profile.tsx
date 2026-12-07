import { useQuery, useQueryClient } from '@tanstack/react-query';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useUserId } from '@/features/auth/session';
import { validateDisplayName } from '@/features/auth/validation';
import { fetchProfile, updateProfile, uploadAvatar } from '@/features/profile/api';
import { COLOR_NAMES, PROFILE_COLORS } from '@/features/profile/colors';
import { toUserMessage } from '@/lib/errors';
import { queryKeys } from '@/lib/query';
import type { Profile } from '@/lib/types';
import { Avatar, Body, Button, ErrorText, Field, Loading, Screen } from '@/ui/components';
import { colors, spacing } from '@/ui/theme';

export default function ProfileScreen() {
  const userId = useUserId();
  const profile = useQuery({
    queryKey: queryKeys.profile(userId),
    queryFn: () => fetchProfile(userId),
  });

  if (profile.isPending) return <Loading />;
  if (profile.error) {
    return (
      <Screen>
        <ErrorText>{toUserMessage(profile.error)}</ErrorText>
      </Screen>
    );
  }
  return <ProfileForm userId={userId} profile={profile.data} />;
}

function ProfileForm({ userId, profile }: { userId: string; profile: Profile }) {
  const queryClient = useQueryClient();
  const [name, setName] = useState(profile.display_name);
  const [color, setColor] = useState(profile.color);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState<'save' | 'avatar' | null>(null);

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: queryKeys.profile(userId) });
    await queryClient.invalidateQueries({ queryKey: ['members'] });
  }

  async function onSave() {
    const invalid = validateDisplayName(name);
    if (invalid) return setError(invalid);
    setBusy('save');
    setError(null);
    setSaved(false);
    try {
      await updateProfile(userId, { display_name: name.trim(), color });
      await refresh();
      setSaved(true);
    } catch (e) {
      setError(toUserMessage(e));
    } finally {
      setBusy(null);
    }
  }

  async function onPickAvatar() {
    // The system photo picker needs no permission for images (expo-image-picker docs, SDK 58).
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.6,
    });
    if (result.canceled || !result.assets[0]) return;
    setBusy('avatar');
    setError(null);
    try {
      const url = await uploadAvatar(userId, result.assets[0]);
      await updateProfile(userId, { avatar_url: url });
      await refresh();
    } catch (e) {
      setError(toUserMessage(e));
    } finally {
      setBusy(null);
    }
  }

  return (
    <Screen>
      <View style={styles.avatarRow}>
        <Avatar name={name || '?'} url={profile.avatar_url} color={color} size={88} />
      </View>
      <Button
        label="Cambiar foto"
        variant="secondary"
        onPress={onPickAvatar}
        loading={busy === 'avatar'}
      />
      <Field label="Nombre" value={name} onChangeText={setName} maxLength={40} />
      <Body>Color en el mapa</Body>
      <View style={styles.colors} accessibilityRole="radiogroup">
        {PROFILE_COLORS.map((c) => (
          <Pressable
            key={c}
            accessibilityRole="radio"
            accessibilityLabel={COLOR_NAMES[c]}
            accessibilityState={{ selected: c === color }}
            onPress={() => setColor(c)}
            style={[styles.swatch, { backgroundColor: c }, c === color && styles.swatchSelected]}
          />
        ))}
      </View>
      <ErrorText>{error}</ErrorText>
      {saved ? <Body muted>Guardado.</Body> : null}
      <Button label="Guardar" onPress={onSave} loading={busy === 'save'} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  avatarRow: { alignItems: 'center' },
  colors: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  swatch: { width: 44, height: 44, borderRadius: 22 },
  swatchSelected: { borderWidth: 4, borderColor: colors.text },
});
