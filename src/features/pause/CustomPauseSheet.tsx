// Date and time picker for a custom pause, in JS (no native picker, so it ships over the air).
import { BlurView } from 'expo-blur';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, SlideInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CUSTOM_MAX_DAYS, customPauseError, dayLabel, hhmm } from '@/location/pause';
import { Button, Icon, IconButton, Text } from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { radius, spacing } from '@/ui/theme';
import { makeStyles, useTheme } from '@/ui/ThemeProvider';

const DAYS_SHOWN = 8;
const STEP_MIN = 15;
const QUICK_TIMES = [7, 8, 18, 22];

/** Next quarter hour at least one hour ahead: a sensible starting point. */
export function defaultCustomEnd(now: Date = new Date()): Date {
  const t = new Date(now.getTime() + 60 * 60_000);
  t.setSeconds(0, 0);
  t.setMinutes(Math.ceil(t.getMinutes() / STEP_MIN) * STEP_MIN);
  return t;
}

function withDay(base: Date, day: Date): Date {
  const t = new Date(day);
  t.setHours(base.getHours(), base.getMinutes(), 0, 0);
  return t;
}

export function CustomPauseSheet(props: {
  visible: boolean;
  initial: Date | null;
  onClose: () => void;
  onConfirm: (end: Date) => void;
}) {
  const t = useTheme();
  const s = useStyles();
  return (
    <Modal visible={props.visible} transparent animationType="none" onRequestClose={props.onClose}>
      <Animated.View entering={FadeIn.duration(150)} style={StyleSheet.absoluteFill}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={props.onClose}
          accessibilityRole="button"
          accessibilityLabel="Cerrar"
        >
          <BlurView intensity={25} tint={t.scheme} style={[StyleSheet.absoluteFill, s.dim]} />
        </Pressable>
      </Animated.View>
      {props.visible ? <SheetBody {...props} /> : null}
    </Modal>
  );
}

/** Mounted each time the sheet opens, so it starts from the current choice. */
function SheetBody({
  initial,
  onClose,
  onConfirm,
}: {
  initial: Date | null;
  onClose: () => void;
  onConfirm: (end: Date) => void;
}) {
  const t = useTheme();
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const [end, setEnd] = useState(() => initial ?? defaultCustomEnd());

  // Built when the sheet opens, so "Hoy" stays right after midnight.
  const [days] = useState(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return Array.from({ length: DAYS_SHOWN }, (_, i) => {
      const d = new Date(today);
      d.setDate(d.getDate() + i);
      return d;
    });
  });

  const error = customPauseError(end);
  const move = (minutes: number) => {
    haptics.tap();
    setEnd((e) => new Date(e.getTime() + minutes * 60_000));
  };

  return (
    <Animated.View
      entering={SlideInDown.duration(250)}
      style={[s.sheet, { paddingBottom: spacing.md + insets.bottom }]}
    >
      <View style={s.grabber} />
      <View style={styles.head}>
        <Text variant="heading">Pausa personalizada</Text>
        <Text variant="caption" tone="muted">
          Elige hasta cuándo pausar (máximo {CUSTOM_MAX_DAYS} días).
        </Text>
      </View>

      <Text variant="overline" tone="subtle">
        Día
      </Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chips}
      >
        {days.map((d) => {
          const active = d.toDateString() === end.toDateString();
          return (
            <Pressable
              key={d.toISOString()}
              accessibilityRole="radio"
              accessibilityState={{ checked: active }}
              onPress={() => {
                haptics.tap();
                setEnd((e) => withDay(e, d));
              }}
              style={[s.chip, active && s.chipActive]}
            >
              <Text variant="label" color={active ? t.colors.onPrimary : t.colors.text}>
                {dayLabel(d)}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <Text variant="overline" tone="subtle">
        Hora
      </Text>
      <View style={s.clock}>
        <View style={styles.stepper}>
          <IconButton icon="add" label="Una hora más" onPress={() => move(60)} />
          <Text variant="caption" tone="muted">
            Hora
          </Text>
          <IconButton icon="remove" label="Una hora menos" onPress={() => move(-60)} />
        </View>
        <View accessible accessibilityLabel={`${dayLabel(end)}, ${hhmm(end)}`}>
          <Text variant="display">{hhmm(end)}</Text>
        </View>
        <View style={styles.stepper}>
          <IconButton icon="add" label="15 minutos más" onPress={() => move(STEP_MIN)} />
          <Text variant="caption" tone="muted">
            Min
          </Text>
          <IconButton icon="remove" label="15 minutos menos" onPress={() => move(-STEP_MIN)} />
        </View>
      </View>
      <View style={styles.quick}>
        {QUICK_TIMES.map((h) => (
          <Pressable
            key={h}
            accessibilityRole="button"
            accessibilityLabel={`A las ${h}:00`}
            onPress={() => {
              haptics.tap();
              setEnd((e) => {
                const n = new Date(e);
                n.setHours(h, 0, 0, 0);
                return n;
              });
            }}
            style={({ pressed }) => [s.quickChip, pressed && styles.pressed]}
          >
            <Text variant="label" color={t.colors.primary}>
              {String(h).padStart(2, '0')}:00
            </Text>
          </Pressable>
        ))}
      </View>

      <View style={[s.summary, error ? { backgroundColor: t.colors.dangerSoft } : null]}>
        <Icon
          name={error ? 'alert-circle-outline' : 'time-outline'}
          size={18}
          color={error ? t.colors.danger : t.colors.primary}
        />
        <Text variant="caption" color={error ? t.colors.danger : undefined} style={styles.flex}>
          {error ?? `Se reanudará ${dayLabel(end).toLowerCase()}, a las ${hhmm(end)}.`}
        </Text>
      </View>

      <Button
        label="Usar esta hora"
        icon="checkmark"
        pill
        disabled={error != null}
        onPress={() => onConfirm(end)}
      />
      <Button label="Cancelar" variant="ghost" onPress={onClose} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  pressed: { opacity: 0.8 },
  head: { gap: 2, marginBottom: spacing.xs },
  chips: { gap: spacing.sm, paddingVertical: 2 },
  stepper: { alignItems: 'center', gap: 2 },
  quick: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, justifyContent: 'center' },
});

const useStyles = makeStyles((t) => ({
  dim: { backgroundColor: t.colors.overlay },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    gap: spacing.sm + 2,
    paddingHorizontal: spacing.md + 4,
    paddingTop: spacing.sm,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    backgroundColor: t.colors.surface,
    borderWidth: t.scheme === 'dark' ? 1 : 0,
    borderColor: t.colors.border,
    ...t.shadows.lg,
  },
  grabber: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: t.colors.border,
    marginBottom: spacing.xs,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.pill,
    backgroundColor: t.colors.surfaceAlt,
  },
  chipActive: { backgroundColor: t.colors.primary },
  clock: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    borderRadius: radius.lg,
    backgroundColor: t.colors.surfaceAlt,
  },
  quickChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: t.colors.primarySoft,
  },
  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.sm + 4,
    borderRadius: radius.md,
    backgroundColor: t.colors.primarySoft,
  },
}));
