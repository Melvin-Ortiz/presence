import { Pressable, Text, View } from 'react-native';

import { haptics } from '@/ui/haptics';
import { fontFamily, spacing } from '@/ui/theme';
import { makeStyles } from '@/ui/ThemeProvider';

import type { ReactionGroup } from './model';

/** Reactions under a bubble; tapping one toggles mine. */
export function ReactionChips({
  groups,
  alignRight,
  onToggle,
}: {
  groups: readonly ReactionGroup[];
  alignRight: boolean;
  onToggle: (emoji: string, mine: boolean) => void;
}) {
  const styles = useStyles();
  if (groups.length === 0) return null;
  return (
    <View style={[styles.row, alignRight && styles.right]}>
      {groups.map((g) => (
        <Pressable
          key={g.emoji}
          onPress={() => {
            haptics.tap();
            onToggle(g.emoji, g.mine);
          }}
          accessibilityRole="button"
          accessibilityState={{ selected: g.mine }}
          accessibilityLabel={`${g.emoji} de ${g.names.join(', ')}. ${
            g.mine ? 'Toca para quitar la tuya' : 'Toca para reaccionar igual'
          }`}
          hitSlop={4}
          style={[styles.chip, g.mine && styles.mine]}
        >
          <Text style={styles.emoji}>{g.emoji}</Text>
          {g.count > 1 ? (
            <Text style={[styles.count, g.mine && styles.countMine]}>{g.count}</Text>
          ) : null}
        </Pressable>
      ))}
    </View>
  );
}

const useStyles = makeStyles(({ colors, radius }) => ({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginTop: -spacing.xs },
  right: { justifyContent: 'flex-end' },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    minHeight: 28,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.pill,
    // No outline, like WhatsApp: a soft fill, and a tinted one for my own reaction.
    backgroundColor: colors.surfaceAlt,
  },
  mine: { backgroundColor: colors.primarySoft },
  emoji: { fontSize: 15 },
  count: { fontSize: 13, fontFamily: fontFamily.semibold, color: colors.muted },
  countMine: { color: colors.primary },
}));
