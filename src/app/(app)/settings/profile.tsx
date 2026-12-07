import { useQuery, useQueryClient } from '@tanstack/react-query';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { useUserId } from '@/features/auth/session';
import { validateDisplayName } from '@/features/auth/validation';
import { fetchProfile, updateProfile, uploadAvatar } from '@/features/profile/api';
import { COLOR_NAMES, PROFILE_COLORS } from '@/features/profile/colors';
import { toUserMessage } from '@/lib/errors';
import { queryKeys } from '@/lib/query';
import type { Profile } from '@/lib/types';
import {
  Avatar,
  Badge,
  Button,
  Card,
  ErrorText,
  Field,
  Icon,
  Loading,
  Screen,
  Text,
} from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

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
  const t = useTheme();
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
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Cambiar foto"
          onPress={onPickAvatar}
          disabled={busy !== null}
        >
          <Avatar name={name || '?'} url={profile.avatar_url} color={color} size={112} ring />
          <View
            style={[
              styles.camera,
              { backgroundColor: t.colors.primary, borderColor: t.colors.background },
            ]}
          >
            {busy === 'avatar' ? (
              <ActivityIndicator color={t.colors.onPrimary} size="small" />
            ) : (
              <Icon name="camera" size={18} color={t.colors.onPrimary} />
            )}
          </View>
        </Pressable>
        <Text variant="caption" tone="muted">
          Toca la foto para cambiarla
        </Text>
      </View>
      <Field
        label="Nombre"
        icon="person-outline"
        value={name}
        onChangeText={setName}
        maxLength={40}
      />
      <Card>
        <Text variant="label">Color en el mapa</Text>
        <View style={styles.colors} accessibilityRole="radiogroup">
          {PROFILE_COLORS.map((c) => (
            <Pressable
              key={c}
              accessibilityRole="radio"
              accessibilityLabel={COLOR_NAMES[c]}
              accessibilityState={{ selected: c === color }}
              onPress={() => {
                haptics.tap();
                setColor(c);
              }}
              style={[
                styles.swatch,
                { backgroundColor: c },
                c === color && { borderColor: t.colors.text, borderWidth: 3 },
              ]}
            >
              {c === color ? <Icon name="checkmark" size={20} color="#FFFFFF" /> : null}
            </Pressable>
          ))}
        </View>
        <Text variant="caption" tone="subtle">
          {COLOR_NAMES[color as keyof typeof COLOR_NAMES] ?? ''}
        </Text>
      </Card>
      <ErrorText>{error}</ErrorText>
      {saved ? <Badge tone="ok" icon="checkmark-circle" label="Guardado" /> : null}
      <Button label="Guardar cambios" icon="checkmark" onPress={onSave} loading={busy === 'save'} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  avatarRow: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.md },
  camera: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colors: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm + 4 },
  swatch: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    borderColor: 'transparent',
  },
});
