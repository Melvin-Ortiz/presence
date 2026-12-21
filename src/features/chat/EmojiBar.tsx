import { Image } from 'expo-image';
import { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeOutDown } from 'react-native-reanimated';

import { Icon } from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { spacing } from '@/ui/theme';
import { makeStyles, useTheme } from '@/ui/ThemeProvider';

import {
  baseOf,
  EMOJI_SECTIONS,
  loadRecent,
  loadTones,
  pushRecent,
  saveRecent,
  saveTones,
  searchEmojis,
  tonesOf,
  withTone,
} from './emojis';
import { STICKERS } from './stickers';
import { STICKER_SOURCE } from './stickers-art';

const RECENT = 'recent';
const STICKER_TAB = 'stickers';
const COLUMNS = 8;
const PANEL_HEIGHT = 232;

/**
 * Emoji panel above the composer, by sections like a phone keyboard, with "Recientes" first and
 * a search box. Each tap inserts one into the draft; a long press on a hand or person opens
 * its skin tones, and the tone picked stays for next time (as on WhatsApp).
 */
export function EmojiBar({
  onPick,
  onSticker,
}: {
  onPick: (emoji: string) => void;
  /** Without it (message requests are text only) the Stickers tab is hidden. */
  onSticker?: (id: string) => void;
}) {
  const styles = useStyles();
  const t = useTheme();
  const { width } = useWindowDimensions();
  const [recent, setRecent] = useState(() => loadRecent());
  const [tones, setTones] = useState(() => loadTones());
  const [query, setQuery] = useState('');
  const [toneFor, setToneFor] = useState<string | null>(null);
  const [tab, setTab] = useState(() => (recent.length > 0 ? RECENT : EMOJI_SECTIONS[0].id));
  const section = EMOJI_SECTIONS.find((s) => s.id === tab);
  const stickerSize = Math.floor((width - spacing.sm * 2) / 4);
  const searching = query.trim().length > 0;
  const list = searching
    ? searchEmojis(query).map((e) => withTone(e, tones))
    : tab === RECENT
      ? recent
      : (section?.emojis ?? []).map((e) => withTone(e, tones));
  const cell = Math.floor((width - spacing.sm * 2) / COLUMNS);

  const pick = (e: string) => {
    haptics.tap();
    onPick(e);
    const next = pushRecent(recent, e);
    setRecent(next);
    saveRecent(next);
  };

  const pickTone = (variant: string) => {
    const base = baseOf(variant);
    const next = { ...tones, [base]: variant };
    setTones(next);
    saveTones(next);
    setToneFor(null);
    pick(variant);
  };

  return (
    <Animated.View
      entering={FadeInDown.duration(160)}
      exiting={FadeOutDown.duration(120)}
      style={styles.panel}
    >
      <View style={styles.search}>
        <Icon name="search" size={16} color={t.colors.subtle} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Buscar emoji"
          placeholderTextColor={t.colors.subtle}
          autoCorrect={false}
          autoCapitalize="none"
          returnKeyType="search"
          accessibilityLabel="Buscar emoji"
          style={[styles.searchInput, { color: t.colors.text }]}
        />
        {searching ? (
          <Pressable
            onPress={() => setQuery('')}
            accessibilityRole="button"
            accessibilityLabel="Borrar búsqueda"
            hitSlop={8}
          >
            <Icon name="close-circle" size={18} color={t.colors.subtle} />
          </Pressable>
        ) : null}
      </View>
      <ScrollView
        horizontal
        keyboardShouldPersistTaps="always"
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.tabs}
        accessibilityRole="tablist"
      >
        {onSticker ? (
          <Tab active={tab === STICKER_TAB} label="Stickers" onPress={() => setTab(STICKER_TAB)}>
            <Icon
              name="sparkles-outline"
              size={20}
              color={tab === STICKER_TAB ? t.colors.primary : t.colors.subtle}
            />
          </Tab>
        ) : null}
        <Tab
          active={!searching && tab === RECENT}
          label="Recientes"
          onPress={() => {
            setQuery('');
            setTab(RECENT);
          }}
        >
          <Icon
            name="time-outline"
            size={20}
            color={tab === RECENT ? t.colors.primary : t.colors.subtle}
          />
        </Tab>
        {EMOJI_SECTIONS.map((s) => (
          <Tab
            key={s.id}
            active={!searching && tab === s.id}
            label={s.title}
            onPress={() => {
              setQuery('');
              setTab(s.id);
            }}
          >
            <Text style={styles.tabEmoji}>{s.icon}</Text>
          </Tab>
        ))}
      </ScrollView>
      <Animated.View
        key={searching ? 'search' : tab}
        entering={FadeIn.duration(120)}
        style={styles.body}
      >
        <ScrollView
          keyboardShouldPersistTaps="always"
          contentContainerStyle={styles.grid}
          showsVerticalScrollIndicator={false}
        >
          {!searching && tab === RECENT && recent.length === 0 ? (
            <Text style={[styles.hint, { color: t.colors.subtle }]}>
              Aquí aparecerán los emojis que más uses.
            </Text>
          ) : null}
          {searching && list.length === 0 ? (
            <Text style={[styles.hint, { color: t.colors.subtle }]}>
              No hay emojis con «{query.trim()}».
            </Text>
          ) : null}
          {!searching && tab === STICKER_TAB && onSticker
            ? STICKERS.map((st) => (
                <Pressable
                  key={st.id}
                  onPress={() => {
                    haptics.tap();
                    onSticker(st.id);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={`Enviar sticker: ${st.name}`}
                  style={({ pressed }) => [
                    styles.item,
                    { width: stickerSize, height: stickerSize },
                    pressed && styles.pressed,
                  ]}
                >
                  <Image
                    source={STICKER_SOURCE[st.id]}
                    contentFit="contain"
                    accessibilityIgnoresInvertColors
                    style={{ width: stickerSize - 12, height: stickerSize - 12 }}
                  />
                </Pressable>
              ))
            : null}
          {!searching && tab === STICKER_TAB
            ? null
            : list.map((e) => (
                <Pressable
                  key={e}
                  onPress={() => pick(e)}
                  onLongPress={
                    tonesOf(baseOf(e))
                      ? () => {
                          haptics.impact();
                          setToneFor(baseOf(e));
                        }
                      : undefined
                  }
                  delayLongPress={300}
                  accessibilityRole="button"
                  accessibilityLabel={`Insertar ${e}`}
                  accessibilityHint={
                    tonesOf(baseOf(e)) ? 'Mantén presionado para elegir el tono de piel' : undefined
                  }
                  style={({ pressed }) => [
                    styles.item,
                    { width: cell, height: cell },
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={styles.emoji}>{e}</Text>
                </Pressable>
              ))}
        </ScrollView>
        {toneFor ? (
          <Pressable
            style={styles.toneBackdrop}
            onPress={() => setToneFor(null)}
            accessibilityLabel="Cerrar tonos de piel"
          >
            <View style={[styles.toneRow, t.shadows.lg]} accessibilityRole="menu">
              {[toneFor, ...(tonesOf(toneFor) ?? [])].map((v) => (
                <Pressable
                  key={v}
                  onPress={() => pickTone(v)}
                  accessibilityRole="menuitem"
                  accessibilityLabel={`Insertar ${v}`}
                  style={({ pressed }) => [
                    styles.toneItem,
                    (pressed || withTone(toneFor, tones) === v) && styles.pressed,
                  ]}
                >
                  <Text style={styles.emoji}>{v}</Text>
                </Pressable>
              ))}
            </View>
          </Pressable>
        ) : null}
      </Animated.View>
    </Animated.View>
  );
}

function Tab({
  active,
  label,
  onPress,
  children,
}: {
  active: boolean;
  label: string;
  onPress: () => void;
  children: React.ReactNode;
}) {
  const styles = useStyles();
  return (
    <Pressable
      onPress={() => {
        haptics.tap();
        onPress();
      }}
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
      style={({ pressed }) => [styles.tab, (active || pressed) && styles.tabActive]}
    >
      <View style={!active && styles.tabDim}>{children}</View>
    </Pressable>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  panel: { backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.divider },
  tabs: { paddingHorizontal: spacing.sm, paddingTop: spacing.xs, gap: 2 },
  tab: { width: 40, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 10 },
  tabActive: { backgroundColor: colors.surfaceAlt },
  tabDim: { opacity: 0.55 },
  tabEmoji: { fontSize: 20 },
  body: { height: PANEL_HEIGHT },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  item: { alignItems: 'center', justifyContent: 'center', borderRadius: 12 },
  pressed: { backgroundColor: colors.surfaceAlt },
  emoji: { fontSize: 28 },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginHorizontal: spacing.sm,
    marginTop: spacing.xs,
    paddingHorizontal: spacing.sm,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surfaceAlt,
  },
  searchInput: { flex: 1, fontSize: 15, paddingVertical: 0 },
  hint: { width: '100%', textAlign: 'center', paddingVertical: spacing.lg, fontSize: 14 },
  toneBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    paddingTop: spacing.sm,
  },
  toneRow: {
    flexDirection: 'row',
    padding: spacing.xs,
    gap: 2,
    borderRadius: 16,
    backgroundColor: colors.elevated,
  },
  toneItem: {
    width: 46,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
  },
}));
