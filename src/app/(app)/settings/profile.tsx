import { useQuery, useQueryClient } from '@tanstack/react-query';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { useUserId } from '@/features/auth/session';
import { validateDisplayName } from '@/features/auth/validation';
import {
  checkUsername,
  birthYearKey,
  fetchBirthYear,
  fetchProfile,
  saveBirthYear,
  updateProfile,
  uploadAvatar,
} from '@/features/profile/api';
import {
  BIO_MAX,
  bioError,
  birthYearError,
  normalizeBio,
  normalizeUsername,
  parseBirthYear,
  USERNAME_MAX,
  usernameError,
  usernameStatusLabel,
} from '@/features/profile/handle';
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
import { withAlpha } from '@/ui/color';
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
import { Glow } from '@/ui/Halo';
import { haptics } from '@/ui/haptics';
import { spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

export default function ProfileScreen() {
  const userId = useUserId();
  const profile = useQuery({
    queryKey: queryKeys.profile(userId),
    queryFn: () => fetchProfile(userId),
  });
  const birth = useQuery({ queryKey: birthYearKey(userId), queryFn: () => fetchBirthYear(userId) });

  if (profile.isPending || birth.isPending) return <Loading />;
  if (profile.error || birth.error) {
    return (
      <Screen>
        <ErrorText>{toUserMessage(profile.error ?? birth.error)}</ErrorText>
      </Screen>
    );
  }
  return <ProfileForm userId={userId} profile={profile.data} savedBirthYear={birth.data} />;
}

type AvatarMode = 'photo' | 'emoji' | 'initials';

/** Asks the server whether a username is free, 500 ms after typing stops. */
function useUsernameCheck(username: string, current: string) {
  const [result, setResult] = useState<{ name: string; text: string; ok: boolean } | null>(null);
  useEffect(() => {
    if (!username || username === current || usernameError(username)) return;
    let live = true;
    const timer = setTimeout(() => {
      checkUsername(username)
        .then((s) => live && setResult({ name: username, ...usernameStatusLabel(s) }))
        .catch((e) => live && setResult({ name: username, text: toUserMessage(e), ok: false }));
    }, 500);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [username, current]);
  return result && result.name === username ? result : null;
}

function ProfileForm({
  userId,
  profile,
  savedBirthYear,
}: {
  userId: string;
  profile: Profile;
  savedBirthYear: number | null;
}) {
  const t = useTheme();
  const queryClient = useQueryClient();
  const [name, setName] = useState(profile.display_name);
  const [color, setColor] = useState(profile.color);
  const [status, setStatus] = useState(profile.status_text ?? '');
  const [username, setUsername] = useState(profile.username ?? '');
  const [bio, setBio] = useState(profile.bio ?? '');
  const [birthYear, setBirthYear] = useState('');
  const handle = useUsernameCheck(username, profile.username ?? '');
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
    const usernameChanged = username !== (profile.username ?? '');
    const invalid =
      validateDisplayName(name) ??
      validateStatus(status) ??
      (usernameChanged && username ? usernameError(username) : null) ??
      (usernameChanged && handle && !handle.ok ? handle.text : null) ??
      bioError(bio) ??
      (savedBirthYear ? null : birthYearError(birthYear));
    if (invalid) return setError(invalid);
    setBusy('save');
    setError(null);
    setSaved(false);
    try {
      await updateProfile(userId, {
        display_name: name.trim(),
        color,
        status_text: normalizeStatus(status),
        bio: normalizeBio(bio),
        ...(usernameChanged ? { username: username || null } : {}),
      });
      const year = parseBirthYear(birthYear);
      if (!savedBirthYear && year) {
        await saveBirthYear(userId, year);
        await queryClient.invalidateQueries({ queryKey: birthYearKey(userId) });
      }
      setBirthYear('');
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
      setMode('photo');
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
      <ProfileHero
        name={name || '?'}
        url={shownUrl}
        emoji={shownEmoji}
        color={color}
        status={normalizeStatus(status)}
        busy={busy === 'avatar'}
        onCamera={() => void onPickPhoto()}
      />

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

      <View>
        <Field
          label="Usuario"
          icon="at-outline"
          placeholder="tu.usuario"
          value={username}
          onChangeText={(v) => setUsername(normalizeUsername(v))}
          autoCapitalize="none"
          autoCorrect={false}
          maxLength={USERNAME_MAX}
          hint="Con él te encuentran en Agregar amigos."
        />
        {username && username !== (profile.username ?? '') ? (
          <Text
            variant="caption"
            numberOfLines={1}
            color={
              usernameError(username)
                ? t.colors.danger
                : handle
                  ? handle.ok
                    ? t.colors.ok
                    : t.colors.danger
                  : t.colors.subtle
            }
            style={styles.handleNote}
          >
            {usernameError(username) ?? handle?.text ?? 'Comprobando…'}
          </Text>
        ) : null}
      </View>

      <Card>
        <Text variant="label">Sobre ti</Text>
        <Field
          label="Una frase corta para tu perfil"
          icon="document-text-outline"
          placeholder="Me gusta la playa y el café"
          value={bio}
          onChangeText={setBio}
          maxLength={BIO_MAX}
          multiline
        />
        <Text variant="caption" tone="subtle" style={styles.counter}>
          {`${bio.trim().length}/${BIO_MAX}`}
        </Text>
      </Card>

      {savedBirthYear ? (
        <Card>
          <Text variant="label">Año de nacimiento</Text>
          <Text tone="muted" numberOfLines={1}>
            {`${savedBirthYear} · No se muestra a nadie`}
          </Text>
        </Card>
      ) : (
        <Field
          label="Año de nacimiento"
          icon="calendar-outline"
          placeholder="1995"
          value={birthYear}
          onChangeText={(v) => setBirthYear(v.replace(/\D/g, '').slice(0, 4))}
          keyboardType="number-pad"
          maxLength={4}
          hint="Protege a menores. No se muestra y no se puede cambiar."
        />
      )}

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

/**
 * Profile header: the avatar as large as it fits, inside a thin light rim with a glow in the
 * member's color, a camera button to change the photo and the status as a pill below.
 */
function ProfileHero({
  name,
  url,
  emoji,
  color,
  status,
  busy,
  onCamera,
}: {
  name: string;
  url: string | null;
  emoji: string | null;
  color: string;
  status: string | null;
  busy: boolean;
  onCamera: () => void;
}) {
  const t = useTheme();
  const light = t.scheme === 'light';
  const rim = HERO_RIM;
  const inner = HERO_SIZE - rim * 2;
  return (
    <View style={styles.hero}>
      <View>
        <Glow
          size={HERO_SIZE * 1.25}
          color={color}
          strength={light ? 0.9 : 1.2}
          style={styles.glow}
        />
        <View
          style={[
            styles.rim,
            {
              padding: rim,
              backgroundColor: light ? '#FFFFFF' : t.colors.surface,
              borderColor: withAlpha(color, light ? 0.22 : 0.4),
              shadowColor: color,
            },
          ]}
        >
          <Avatar name={name} url={url} emoji={emoji} color={color} size={inner} />
          {url ? null : (
            <LinearGradient
              pointerEvents="none"
              colors={['rgba(255,255,255,0.22)', 'rgba(255,255,255,0)']}
              start={{ x: 0.15, y: 0 }}
              end={{ x: 0.6, y: 0.6 }}
              style={[styles.sheen, { top: rim, left: rim, width: inner, height: inner }]}
            />
          )}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Cambiar foto"
            disabled={busy}
            onPress={() => {
              haptics.tap();
              onCamera();
            }}
            hitSlop={8}
            style={({ pressed }) => [
              styles.camera,
              { borderColor: light ? '#FFFFFF' : t.colors.surface },
              pressed && styles.cameraPressed,
            ]}
          >
            <LinearGradient
              colors={t.colors.gradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[StyleSheet.absoluteFill, styles.round]}
            />
            {busy ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <Icon name="camera" size={20} color="#FFFFFF" />
            )}
          </Pressable>
        </View>
      </View>
      {status ? (
        <View
          style={[
            styles.statusPill,
            { backgroundColor: t.colors.surface, borderColor: withAlpha(color, 0.25) },
          ]}
        >
          <Text variant="bodyStrong" color={t.colors.primary} numberOfLines={1}>
            {status}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const HERO_SIZE = 168;
const HERO_RIM = 5;

const styles = StyleSheet.create({
  handleNote: { marginTop: spacing.xs },
  counter: { textAlign: 'right' },
  hero: {
    alignItems: 'center',
    gap: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  rim: {
    width: HERO_SIZE,
    height: HERO_SIZE,
    borderRadius: HERO_SIZE / 2,
    borderWidth: 1,
    shadowOpacity: 0.32,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 10 },
    elevation: 8,
  },
  sheen: { position: 'absolute', borderRadius: HERO_SIZE / 2 },
  glow: { marginTop: 8 },
  round: { borderRadius: 999 },
  camera: {
    position: 'absolute',
    right: 2,
    bottom: 6,
    width: 46,
    height: 46,
    borderRadius: 23,
    borderWidth: 3,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraPressed: { transform: [{ scale: 0.94 }] },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    maxWidth: '86%',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: 999,
    borderWidth: 1,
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
