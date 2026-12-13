import { Image } from 'expo-image';
import { useState } from 'react';
import { Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeOutDown } from 'react-native-reanimated';

import { Icon } from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { spacing } from '@/ui/theme';
import { makeStyles, useTheme } from '@/ui/ThemeProvider';

import { EMOJI_SECTIONS, loadRecent, pushRecent, saveRecent } from './emojis';
import { STICKERS } from './stickers';
import { STICKER_SOURCE } from './stickers-art';

const RECENT = 'recent';
const STICKER_TAB = 'stickers';
const COLUMNS = 8;
const PANEL_HEIGHT = 232;

/**
 * Emoji panel above the composer, by sections like a phone keyboard ("Recientes" first once
 * there are some). Each tap inserts one into the draft.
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
  const [tab, setTab] = useState(() => (recent.length > 0 ? RECENT : EMOJI_SECTIONS[0].id));
  const section = EMOJI_SECTIONS.find((s) => s.id === tab);
  const stickerSize = Math.floor((width - spacing.sm * 2) / 4);
  const list = tab === RECENT ? recent : (section?.emojis ?? []);
  const cell = Math.floor((width - spacing.sm * 2) / COLUMNS);

  const pick = (e: string) => {
    haptics.tap();
    onPick(e);
    const next = pushRecent(recent, e);
    setRecent(next);
    saveRecent(next);
  };

  return (
    <Animated.View
      entering={FadeInDown.duration(160)}
      exiting={FadeOutDown.duration(120)}
      style={styles.panel}
    >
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
        {recent.length > 0 ? (
          <Tab active={tab === RECENT} label="Recientes" onPress={() => setTab(RECENT)}>
            <Icon
              name="time-outline"
              size={20}
              color={tab === RECENT ? t.colors.primary : t.colors.subtle}
            />
          </Tab>
        ) : null}
        {EMOJI_SECTIONS.map((s) => (
          <Tab key={s.id} active={tab === s.id} label={s.title} onPress={() => setTab(s.id)}>
            <Text style={styles.tabEmoji}>{s.icon}</Text>
          </Tab>
        ))}
      </ScrollView>
      <Animated.View key={tab} entering={FadeIn.duration(120)} style={styles.body}>
        <ScrollView
          keyboardShouldPersistTaps="always"
          contentContainerStyle={styles.grid}
          showsVerticalScrollIndicator={false}
        >
          {tab === STICKER_TAB && onSticker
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
          {tab === STICKER_TAB
            ? null
            : list.map((e) => (
                <Pressable
                  key={e}
                  onPress={() => pick(e)}
                  accessibilityRole="button"
                  accessibilityLabel={`Insertar ${e}`}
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
}));
