import { Pressable, ScrollView, Text } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';

import { haptics } from '@/ui/haptics';
import { spacing } from '@/ui/theme';
import { makeStyles } from '@/ui/ThemeProvider';

import { COMPOSER_EMOJIS } from './model';

/** Quick emojis above the composer; each tap inserts one into the draft. */
export function EmojiBar({ onPick }: { onPick: (emoji: string) => void }) {
  const styles = useStyles();
  return (
    <Animated.View entering={FadeInDown.duration(160)} exiting={FadeOutDown.duration(120)}>
      <ScrollView
        horizontal
        keyboardShouldPersistTaps="always"
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
        style={styles.bar}
      >
        {COMPOSER_EMOJIS.map((e) => (
          <Pressable
            key={e}
            onPress={() => {
              haptics.tap();
              onPick(e);
            }}
            accessibilityRole="button"
            accessibilityLabel={`Insertar ${e}`}
            style={({ pressed }) => [styles.item, pressed && styles.pressed]}
          >
            <Text style={styles.emoji}>{e}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </Animated.View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  bar: { backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.divider },
  row: { paddingHorizontal: spacing.sm, paddingVertical: spacing.xs },
  item: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 22 },
  pressed: { backgroundColor: colors.surfaceAlt },
  emoji: { fontSize: 26 },
}));
