import { useQuery, useQueryClient } from '@tanstack/react-query';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { ActivityIndicator, Pressable, Text as RNText, StyleSheet, View } from 'react-native';

import { useUserId } from '@/features/auth/session';
import { validateDisplayName } from '@/features/auth/validation';
import { fetchProfile, updateProfile, uploadAvatar } from '@/features/profile/api';
import { COLOR_NAMES, PROFILE_COLORS } from '@/features/profile/colors';
import {
  AVATAR_EMOJIS,
  normalizeStatus,
  STATUS_MAX,
  STATUS_PRESETS,
  validateStatus,
} from '@/features/profile/presets';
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
  Segmented,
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

type AvatarMode = 'photo' | 'emoji' | 'initials';

function ProfileForm({ userId, profile }: { userId: string; profile: Profile }) {
  const t = useTheme();
  const queryClient = useQueryClient();
  const [name, setName] = useState(profile.display_name);
  const [color, setColor] = useState(profile.color);
  const [status, setStatus] = useState(profile.status_text ?? '');
  const [mode, setMode] = useState<AvatarMode>(
    profile.avatar_url ? 'photo' : profile.avatar_emoji ? 'emoji' : 'initials',
  );
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState<'save' | 'avatar' | null>(null);

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: queryKeys.profile(userId) });
    await queryClient.invalidateQueries({ queryKey: ['members'] });
    await queryClient.invalidateQueries({ queryKey: ['map-members'] });
  }

  async function saveAvatar(patch: Partial<Pick<Profile, 'avatar_url' | 'avatar_emoji'>>) {
    setBusy('avatar');
    setError(null);
    try {
      await updateProfile(userId, patch);
      await refresh();
      haptics.success();
    } catch (e) {
      setError(toUserMessage(e));
    } finally {
      setBusy(null);
    }
  }

  async function onSave() {
    const invalid = validateDisplayName(name) ?? validateStatus(status);
    if (invalid) return setError(invalid);
    setBusy('save');
    setError(null);
    setSaved(false);
    try {
      await updateProfile(userId, {
        display_name: name.trim(),
        color,
        status_text: normalizeStatus(status),
      });
      await refresh();
      haptics.success();
      setSaved(true);
    } catch (e) {
      setError(toUserMessage(e));
    } finally {
      setBusy(null);
    }
  }

  async function onPickPhoto() {
    // The system photo picker needs no permission for images (expo-image-picker docs, SDK 58).
    let result: ImagePicker.ImagePickerResult;
    try {
      result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.6,
      });
    } catch (e) {
      setError(toUserMessage(e));
      return;
    }
    if (result.canceled || !result.assets[0]) return;
    setBusy('avatar');
    setError(null);
    try {
      const url = await uploadAvatar(userId, result.assets[0]);
      await updateProfile(userId, { avatar_url: url });
      await refresh();
      haptics.success();
    } catch (e) {
      setError(toUserMessage(e));
    } finally {
      setBusy(null);
    }
  }

  function onMode(next: AvatarMode) {
    setMode(next);
    if (next === 'initials' && (profile.avatar_url || profile.avatar_emoji)) {
      void saveAvatar({ avatar_url: null, avatar_emoji: null });
    }
  }

  const shownUrl = mode === 'photo' ? profile.avatar_url : null;
  const shownEmoji = mode === 'emoji' ? profile.avatar_emoji : null;

  return (
    <Screen>
      <View style={styles.avatarRow}>
        <View>
          <Avatar
            name={name || '?'}
            url={shownUrl}
            emoji={shownEmoji}
            color={color}
            size={112}
            ring
          />
          {busy === 'avatar' ? (
            <View
              style={[
                styles.camera,
                { backgroundColor: t.colors.primary, borderColor: t.colors.background },
              ]}
            >
              <ActivityIndicator color={t.colors.onPrimary} size="small" />
            </View>
          ) : null}
        </View>
        {normalizeStatus(status) ? <Badge tone="primary" label={normalizeStatus(status)!} /> : null}
      </View>

      <Card>
        <Text variant="label">Avatar</Text>
        <Segmented
          label="Tipo de avatar"
          value={mode}
          onChange={onMode}
          options={[
            { value: 'photo', label: 'Foto', icon: 'image-outline' },
            { value: 'emoji', label: 'Emoji', icon: 'happy-outline' },
            { value: 'initials', label: 'Iniciales', icon: 'text-outline' },
          ]}
        />
        {mode === 'photo' ? (
          <Button
            label={profile.avatar_url ? 'Cambiar foto' : 'Elegir de la galería'}
            icon="images-outline"
            variant="secondary"
            size="md"
            onPress={onPickPhoto}
            disabled={busy !== null}
          />
        ) : null}
        {mode === 'emoji' ? (
          <View style={styles.emojiGrid} accessibilityRole="radiogroup">
            {AVATAR_EMOJIS.map((e) => {
              const on = profile.avatar_emoji === e;
              return (
                <Pressable
                  key={e}
                  accessibilityRole="radio"
                  accessibilityLabel={`Emoji ${e}`}
                  accessibilityState={{ selected: on }}
                  disabled={busy !== null}
                  onPress={() => {
                    haptics.tap();
                    void saveAvatar({ avatar_emoji: e, avatar_url: null });
                  }}
                  style={[
                    styles.emoji,
                    { backgroundColor: on ? t.colors.primarySoft : t.colors.surfaceAlt },
                    on && { borderColor: t.colors.primary },
                  ]}
                >
                  <RNText style={styles.emojiText} allowFontScaling={false}>
                    {e}
                  </RNText>
                </Pressable>
              );
            })}
          </View>
        ) : null}
        {mode === 'initials' ? (
          <Text variant="caption" tone="muted">
            Se muestran tus iniciales sobre tu color.
          </Text>
        ) : null}
      </Card>

      <Field
        label="Nombre"
        icon="person-outline"
        value={name}
        onChangeText={setName}
        maxLength={40}
      />

      <Card>
        <Text variant="label">Estado</Text>
        <Field
          label="Lo verá tu círculo en el mapa"
          icon="chatbubble-ellipses-outline"
          placeholder="¿Qué estás haciendo?"
          value={status}
          onChangeText={setStatus}
          maxLength={STATUS_MAX}
        />
        <View style={styles.chips}>
          {STATUS_PRESETS.map((p) => {
            const value = `${p.emoji} ${p.text}`;
            const on = normalizeStatus(status) === value;
            return (
              <Pressable
                key={p.text}
                accessibilityRole="button"
                accessibilityLabel={`Estado: ${p.text}`}
                accessibilityState={{ selected: on }}
                onPress={() => {
                  haptics.tap();
                  setStatus(on ? '' : value);
                }}
                style={[
                  styles.chip,
                  { backgroundColor: on ? t.colors.primary : t.colors.surfaceAlt },
                ]}
              >
                <Text variant="caption" color={on ? t.colors.onPrimary : t.colors.text}>
                  {value}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </Card>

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
  emojiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  emoji: {
    width: 46,
    height: 46,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  emojiText: { fontSize: 24 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs + 2 },
  chip: { paddingHorizontal: spacing.sm + 4, paddingVertical: spacing.xs + 2, borderRadius: 999 },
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
