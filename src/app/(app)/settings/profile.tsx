import { useQuery, useQueryClient } from '@tanstack/react-query';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { useUserId } from '@/features/auth/session';
import { validateDisplayName } from '@/features/auth/validation';
import { fetchProfile, updateProfile, uploadAvatar } from '@/features/profile/api';
import { COLOR_NAMES, PROFILE_COLORS } from '@/features/profile/colors';
import {
  AVATAR_CATEGORIES,
  AVATAR_PACK,
  avatarCategory,
  normalizeStatus,
  STATUS_MAX,
  STATUS_PRESETS,
  validateStatus,
} from '@/features/profile/presets';
import { toUserMessage } from '@/lib/errors';
import { queryKeys } from '@/lib/query';
import type { Profile } from '@/lib/types';
import { avatarArt } from '@/ui/avatar-art';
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
import { gridLayout } from '@/ui/grid';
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

  const [category, setCategory] = useState(() => avatarCategory(profile.avatar_emoji));
  const [gridWidth, setGridWidth] = useState(0);
  const grid = gridLayout(gridWidth, { minCell: GRID_MIN_CELL, gap: GRID_GAP });
  const avatarSize = Math.min(64, Math.floor(grid.cell - 10));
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
        {normalizeStatus(status) ? (
          <View style={styles.center}>
            <Badge tone="primary" label={normalizeStatus(status)!} />
          </View>
        ) : null}
      </View>

      <Card>
        <Text variant="label">Avatar</Text>
        <Segmented
          label="Tipo de avatar"
          value={mode}
          onChange={onMode}
          options={[
            { value: 'photo', label: 'Foto', icon: 'image-outline' },
            { value: 'emoji', label: 'Avatar', icon: 'happy-outline' },
            { value: 'initials', label: 'Color', icon: 'color-palette-outline' },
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
          <>
            <View style={styles.tabs} accessibilityRole="tablist">
              {AVATAR_CATEGORIES.map((c) => {
                const on = category === c.id;
                return (
                  <Pressable
                    key={c.id}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: on }}
                    onPress={() => {
                      haptics.tap();
                      setCategory(c.id);
                    }}
                    style={[
                      styles.chip,
                      styles.tab,
                      { backgroundColor: on ? t.colors.primary : t.colors.surfaceAlt },
                    ]}
                  >
                    <Text variant="caption" color={on ? t.colors.onPrimary : t.colors.text}>
                      {c.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <View
              style={styles.emojiGrid}
              accessibilityRole="radiogroup"
              onLayout={(e) => setGridWidth(e.nativeEvent.layout.width)}
            >
              {gridWidth > 0
                ? AVATAR_PACK.filter(
                    (a) => a.category === category && avatarArt(a.emoji) !== null,
                  ).map((a) => {
                    const on = profile.avatar_emoji === a.emoji;
                    return (
                      <Pressable
                        key={a.emoji}
                        accessibilityRole="radio"
                        accessibilityLabel={a.label}
                        accessibilityState={{ selected: on }}
                        disabled={busy !== null}
                        onPress={() => {
                          haptics.tap();
                          void saveAvatar({ avatar_emoji: a.emoji, avatar_url: null });
                        }}
                        style={[styles.cell, { width: grid.cell, height: grid.cell }]}
                      >
                        <View
                          style={[
                            styles.emoji,
                            {
                              width: avatarSize + 8,
                              height: avatarSize + 8,
                              borderRadius: (avatarSize + 8) / 2,
                            },
                            on && { borderColor: t.colors.primary },
                          ]}
                        >
                          <Avatar
                            name={name || '?'}
                            url={null}
                            emoji={a.emoji}
                            color={color}
                            size={avatarSize}
                          />
                        </View>
                      </Pressable>
                    );
                  })
                : null}
            </View>
          </>
        ) : null}
        {mode === 'initials' ? (
          <Text variant="caption" tone="muted">
            Tus iniciales sobre un color sólido. Elígelo abajo.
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
        <Text variant="label">Tu color</Text>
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

/** Avatar picker grid: cells of at least 60 dp, stretched to fill each row. */
const GRID_MIN_CELL = 60;
const GRID_GAP = spacing.sm;

const styles = StyleSheet.create({
  center: { alignItems: 'center' },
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
  emojiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: GRID_GAP },
  cell: { alignItems: 'center', justifyContent: 'center' },
  emoji: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  // Six categories in a 3 x 2 grid: all visible, none cut off at the card edge.
  tabs: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs + 2 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs + 2 },
  tab: { flexGrow: 1, flexBasis: '30%', alignItems: 'center' },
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
