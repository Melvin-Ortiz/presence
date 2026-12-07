import Ionicons from '@expo/vector-icons/Ionicons';
import { forwardRef, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type TextInputInstance,
  type TextInputProps,
} from 'react-native';

import { Text, type IconName } from '@/ui/components';
import { fontFamily, spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

type Props = TextInputProps & {
  label: string;
  icon: IconName;
  /** Shown under the field when there is no error (for example the password rule). */
  hint?: string;
  /** Shown under the field, with an icon so it does not rely on color alone. */
  error?: string | null;
  /** Adds a show/hide toggle and starts hidden. */
  password?: boolean;
};

/**
 * Auth input: visible label, 56 dp box with a focus ring, and the field's own error below it.
 * Keeps its value when sign-in fails (the screen owns the state).
 */
export const AuthField = forwardRef<TextInputInstance, Props>(function AuthField(
  {
    label,
    icon,
    hint,
    error,
    password,
    editable = true,
    onFocus,
    onBlur,
    secureTextEntry,
    ...props
  },
  ref,
) {
  const t = useTheme();
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(true);
  const border = error ? t.colors.danger : focused ? t.colors.primary : t.colors.border;
  return (
    <View style={styles.field}>
      <Text variant="label">{label}</Text>
      <View
        style={[
          styles.box,
          {
            backgroundColor: editable ? t.colors.surface : t.colors.surfaceAlt,
            borderColor: border,
            borderWidth: focused || error ? 1.5 : 1,
          },
        ]}
      >
        <Ionicons
          name={icon}
          size={20}
          color={error ? t.colors.danger : focused ? t.colors.primary : t.colors.subtle}
        />
        <TextInput
          ref={ref}
          accessibilityLabel={label}
          accessibilityHint={error ?? hint}
          placeholderTextColor={t.colors.subtle}
          selectionColor={t.colors.primary}
          editable={editable}
          secureTextEntry={password ? hidden : secureTextEntry}
          autoCorrect={false}
          style={[styles.input, { color: t.colors.text }]}
          {...props}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
        />
        {password ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Mostrar contraseña' : 'Ocultar contraseña'}
            hitSlop={10}
            onPress={() => setHidden((h) => !h)}
            style={styles.eye}
          >
            <Ionicons
              name={hidden ? 'eye-outline' : 'eye-off-outline'}
              size={22}
              color={t.colors.muted}
            />
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <View style={styles.message} accessibilityLiveRegion="polite">
          <Ionicons name="alert-circle" size={16} color={t.colors.danger} />
          <Text variant="caption" tone="danger" style={styles.flex}>
            {error}
          </Text>
        </View>
      ) : hint ? (
        <Text variant="caption" tone="muted">
          {hint}
        </Text>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  flex: { flex: 1 },
  field: { gap: spacing.sm },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 4,
    minHeight: 56,
    borderRadius: 15,
    paddingLeft: spacing.md,
    paddingRight: spacing.xs,
  },
  input: {
    flex: 1,
    minWidth: 0,
    minHeight: 54,
    fontFamily: fontFamily.regular,
    fontSize: 16,
    paddingVertical: spacing.sm,
  },
  eye: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  message: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.xs + 2 },
});
