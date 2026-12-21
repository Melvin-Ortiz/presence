import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { ChatBackdrop } from '@/features/chat/ChatBackdrop';
import {
  ANIMATED,
  ARTS,
  backgroundFor,
  GRADIENTS,
  sameBackground,
  SOLIDS,
  useChatBackgrounds,
  type ChatBackground,
} from '@/features/chat/backgrounds';
import { useConversations } from '@/features/chat/hooks';
import { conversationTitle } from '@/features/chat/model';
import { Button, Icon, Screen, Segmented, Text } from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { HeaderArt, IdentityHeader, useIdentityHeaderOptions } from '@/ui/IdentityHeader';
import { radius, spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

type Scope = 'chat' | 'all';
const TILE = 68;

/**
 * Background of one chat, or of every chat without its own: soft colors, gradients, slowly
 * moving gradients or a photo from the phone. Saved on this phone only.
 */
export default function ChatBackgroundScreen() {
  const t = useTheme();
  const screen = useWindowDimensions();
  const headerOptions = useIdentityHeaderOptions();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const chat = useConversations().data?.find((c) => c.id === id);
  const { prefs, update } = useChatBackgrounds();
  const [scope, setScope] = useState<Scope>(id ? 'chat' : 'all');
  const target = scope === 'chat' && id ? id : null;
  const current: ChatBackground =
    target === null ? (prefs.global ?? { kind: 'default' }) : backgroundFor(prefs, target);
  const ownForChat = !!(id && prefs.perChat[id]);
  const mode = t.scheme === 'dark' ? 'dark' : 'light';

  const choose = (bg: ChatBackground) => {
    haptics.tap();
    update(target, bg);
  };

  async function pickPhoto() {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Sin acceso a tus fotos', 'Permite el acceso en los ajustes del teléfono.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [9, 16],
      quality: 0.5,
      base64: true,
    });
    const asset = result.canceled ? null : result.assets[0];
    if (!asset?.base64) return;
    choose({ kind: 'photo', uri: `data:image/jpeg;base64,${asset.base64}` });
  }

  const tile = (key: string, bg: ChatBackground, label: string, face: React.ReactNode) => {
    const selected = sameBackground(current, bg);
    return (
      <Pressable
        key={key}
        onPress={() => choose(bg)}
        accessibilityRole="radio"
        accessibilityState={{ selected }}
        accessibilityLabel={label}
        style={styles.tileWrap}
      >
        <View
          style={[
            styles.tile,
            { borderColor: selected ? t.colors.primary : t.colors.border },
            selected && styles.tileSelected,
          ]}
        >
          {face}
          {selected ? (
            <View style={[styles.check, { backgroundColor: t.colors.primary }]}>
              <Icon name="checkmark" size={14} color={t.colors.onPrimary} />
            </View>
          ) : null}
        </View>
        <Text variant="caption" tone="muted" numberOfLines={1}>
          {label}
        </Text>
      </Pressable>
    );
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: '', ...headerOptions }} />
      <IdentityHeader art={<HeaderArt name="headerSettings" />}>
        <Text variant="title">Fondo del chat</Text>
        <Text tone="muted" numberOfLines={1}>
          {id && chat ? conversationTitle(chat) : 'Para todos tus chats'}
        </Text>
      </IdentityHeader>

      {/* Live preview shaped like the phone's screen, so a photo is framed as in the chat
          (a wide strip cut the faces off). Two sample bubbles and the composer pill. */}
      <View
        style={[
          styles.preview,
          {
            width: PREVIEW_W,
            height: Math.round(PREVIEW_W * (screen.height / Math.max(1, screen.width))),
            backgroundColor: t.colors.chatBackground,
            borderColor: t.colors.border,
          },
        ]}
      >
        <ChatBackdrop background={current} />
        <View style={[styles.bubble, styles.theirs, { backgroundColor: t.colors.bubbleTheirs }]}>
          <Text variant="caption">¿Ya llegaste?</Text>
        </View>
        <View style={[styles.bubble, styles.mine, { backgroundColor: t.colors.bubbleMine }]}>
          <Text variant="caption" style={{ color: t.colors.onBubbleMine }}>
            En 5 minutos 👋
          </Text>
        </View>
        <View style={[styles.composerPill, { backgroundColor: t.colors.surface }]} />
      </View>

      {id ? (
        <Segmented<Scope>
          label="Dónde se usa"
          value={scope}
          onChange={setScope}
          options={[
            { value: 'chat', label: 'Solo este chat' },
            { value: 'all', label: 'Todos los chats' },
          ]}
        />
      ) : null}

      <Text variant="bodyStrong" style={styles.section}>
        Colores
      </Text>
      <View style={styles.grid}>
        {tile(
          'default',
          { kind: 'default' },
          'Predeterminado',
          <View style={[StyleSheet.absoluteFill, { backgroundColor: t.colors.chatBackground }]} />,
        )}
        {SOLIDS.map((s) =>
          tile(
            s.id,
            { kind: 'solid', id: s.id },
            s.name,
            <View style={[StyleSheet.absoluteFill, { backgroundColor: s.color[mode] }]} />,
          ),
        )}
      </View>

      <Text variant="bodyStrong" style={styles.section}>
        Degradados
      </Text>
      <View style={styles.grid}>
        {GRADIENTS.map((g) =>
          tile(
            g.id,
            { kind: 'gradient', id: g.id },
            g.name,
            <LinearGradient
              colors={g.stops[mode]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />,
          ),
        )}
      </View>

      <Text variant="bodyStrong" style={styles.section}>
        Animados
      </Text>
      <View style={styles.grid}>
        {ANIMATED.map((a) =>
          tile(
            a.id,
            { kind: 'animated', id: a.id },
            a.name,
            <ChatBackdrop background={{ kind: 'animated', id: a.id }} />,
          ),
        )}
      </View>

      <Text variant="bodyStrong" style={styles.section}>
        Dibujos
      </Text>
      <View style={styles.grid}>
        {ARTS.map((a) =>
          tile(
            a.id,
            { kind: 'art', id: a.id },
            a.name,
            <ChatBackdrop background={{ kind: 'art', id: a.id }} />,
          ),
        )}
      </View>

      <Text variant="bodyStrong" style={styles.section}>
        Tu foto
      </Text>
      <Button
        label={current.kind === 'photo' ? 'Cambiar foto' : 'Elegir de tus fotos'}
        icon="image-outline"
        variant="secondary"
        onPress={() => void pickPhoto()}
      />

      {id && scope === 'chat' && ownForChat ? (
        <View style={styles.reset}>
          <Button
            label="Usar el fondo de todos los chats"
            variant="ghost"
            onPress={() => {
              haptics.tap();
              update(id, null);
            }}
          />
        </View>
      ) : null}
      <Text variant="caption" tone="muted" align="center" style={styles.note}>
        Solo se guarda en este teléfono.
      </Text>
    </Screen>
  );
}

/** Width of the phone-shaped preview; its height follows the screen's proportions. */
const PREVIEW_W = 150;

const styles = StyleSheet.create({
  preview: {
    alignSelf: 'center',
    borderRadius: 22,
    borderWidth: 3,
    overflow: 'hidden',
    padding: spacing.sm,
    justifyContent: 'flex-end',
    gap: 6,
    marginBottom: spacing.md,
  },
  bubble: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 5,
    borderRadius: 12,
    maxWidth: '85%',
  },
  composerPill: { height: 22, borderRadius: 11, marginTop: 4 },
  theirs: { alignSelf: 'flex-start', borderBottomLeftRadius: 4 },
  mine: { alignSelf: 'flex-end', borderBottomRightRadius: 4 },
  section: { marginTop: spacing.lg, marginBottom: spacing.sm },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  tileWrap: { width: TILE, alignItems: 'center', gap: 4 },
  tile: {
    width: TILE,
    height: TILE * 1.3,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  tileSelected: { borderWidth: 2 },
  check: {
    position: 'absolute',
    right: 4,
    bottom: 4,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reset: { marginTop: spacing.md },
  note: { marginTop: spacing.lg },
});
