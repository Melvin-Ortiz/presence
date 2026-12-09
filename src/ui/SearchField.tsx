import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { Icon, Text } from './components';
import { haptics } from './haptics';
import { fontFamily, radius, spacing } from './theme';
import { useTheme } from './ThemeProvider';

/** Pill search box with a clear button, as on Chats. */
export function SearchField({
  value,
  onChange,
  placeholder,
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  label: string;
}) {
  const t = useTheme();
  return (
    <View style={[styles.search, { backgroundColor: t.colors.surfaceAlt }]}>
      <Icon name="search" size={18} color={t.colors.subtle} />
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={t.colors.subtle}
        selectionColor={t.colors.primary}
        accessibilityLabel={label}
        returnKeyType="search"
        autoCorrect={false}
        style={[styles.input, { color: t.colors.text }]}
      />
      {value ? (
        <Pressable accessibilityLabel="Borrar búsqueda" hitSlop={10} onPress={() => onChange('')}>
          <Icon name="close-circle" size={18} color={t.colors.subtle} />
        </Pressable>
      ) : null}
    </View>
  );
}

export type ChipOption<T extends string> = { value: T; label: string; count?: number };

/** One-choice pills that scroll sideways when they do not fit; the chosen one is filled. */
export function FilterChips<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: ChipOption<T>[];
  value: T;
  onChange: (v: T) => void;
  label: string;
}) {
  const t = useTheme();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.chips}
      accessibilityRole="tablist"
      accessibilityLabel={label}
      style={styles.chipsScroll}
    >
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            onPress={() => {
              if (on) return;
              haptics.tap();
              onChange(o.value);
            }}
            style={({ pressed }) => [
              styles.chip,
              on
                ? { backgroundColor: t.colors.primary, borderColor: t.colors.primary }
                : { backgroundColor: t.colors.surface, borderColor: t.colors.border },
              pressed && styles.pressed,
            ]}
          >
            <Text variant="label" color={on ? t.colors.onPrimary : t.colors.text} numberOfLines={1}>
              {o.label}
            </Text>
            {o.count !== undefined ? (
              <Text
                variant="caption"
                color={on ? 'rgba(255,255,255,0.8)' : t.colors.subtle}
                style={styles.count}
              >
                {String(o.count)}
              </Text>
            ) : null}
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 46,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
  },
  input: { flex: 1, fontFamily: fontFamily.regular, fontSize: 16, paddingVertical: 10 },
  chipsScroll: { marginHorizontal: -spacing.lg, flexGrow: 0 },
  chips: { gap: spacing.xs + 2, paddingHorizontal: spacing.lg },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 36,
    paddingHorizontal: spacing.md - 2,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  count: { fontVariant: ['tabular-nums'] },
  pressed: { opacity: 0.8 },
});
