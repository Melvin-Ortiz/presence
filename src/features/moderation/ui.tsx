import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { radius, spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

/** Pills that wrap to the next row instead of squeezing their labels. */
export function Chips<T extends string | number>({
  options,
  value,
  onChange,
  label,
}: {
  options: readonly { value: T; label: string }[];
  value: T | null;
  onChange: (v: T) => void;
  label: string;
}) {
  const t = useTheme();
  return (
    <View style={styles.wrap} accessibilityRole="radiogroup" accessibilityLabel={label}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={String(o.value)}
            accessibilityRole="radio"
            accessibilityState={{ selected: on }}
            onPress={() => {
              haptics.tap();
              onChange(o.value);
            }}
            style={[
              styles.chip,
              {
                backgroundColor: on ? t.colors.primary : t.colors.surface,
                borderColor: on ? t.colors.primary : t.colors.border,
              },
            ]}
          >
            <Text variant="label" color={on ? t.colors.onPrimary : t.colors.text} numberOfLines={1}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Severity dot + label for the queue. 1 = most urgent. */
export function PriorityTag({ priority }: { priority: number }) {
  const t = useTheme();
  const color = priority <= 1 ? t.colors.danger : priority <= 3 ? t.colors.warn : t.colors.subtle;
  return (
    <View style={styles.tag}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text variant="caption" tone="muted">
        {priority <= 1 ? 'Urgente' : priority <= 3 ? 'Alta' : 'Normal'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
});
