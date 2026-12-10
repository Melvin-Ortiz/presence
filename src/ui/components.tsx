// Presence UI kit (docs/10-plan-v2.md, "Sistema de diseño"). Every component reads the
// active theme, so screens get light and dark mode by using these instead of raw styles.
import Ionicons from '@expo/vector-icons/Ionicons';
import { BlurView } from 'expo-blur';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState, type ComponentProps, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Animated,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text as RNText,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { initials } from '@/features/profile/colors';
import { errorKind, toUserMessage, type ErrorKind } from '@/lib/errors';

import { mix, ringStops } from './color';
import { colorBase, EDGE, Gloss, Raised, surfaceBase } from './depth';
import { avatarArt, avatarBackground } from './avatar-art';
import { Glow, Ripples, SpinRing, spinStops } from './Halo';
import { haptics } from './haptics';
import { fontFamily, radius, spacing, type TextVariant } from './theme';
import { Illustration } from './Illustration';
import type { IllustrationName } from './illustrations';
import { KeyboardAware } from './keyboard';
import { useTheme } from './ThemeProvider';

export type IconName = ComponentProps<typeof Ionicons>['name'];

// ---------------------------------------------------------------- text

type TextProps = {
  children: ReactNode;
  variant?: TextVariant;
  color?: string;
  tone?: 'default' | 'muted' | 'subtle' | 'primary' | 'danger' | 'ok' | 'onPrimary';
  align?: TextStyle['textAlign'];
  numberOfLines?: number;
  style?: StyleProp<TextStyle>;
  accessibilityRole?: 'header' | 'text' | 'alert';
  /** Caps Dynamic Type growth where space is fixed (map controls). */
  maxFontSizeMultiplier?: number;
};

export function Text({
  children,
  variant = 'body',
  color,
  tone = 'default',
  align,
  numberOfLines,
  style,
  accessibilityRole,
  maxFontSizeMultiplier,
}: TextProps) {
  const t = useTheme();
  const toneColor = {
    default: t.colors.text,
    muted: t.colors.muted,
    subtle: t.colors.subtle,
    primary: t.colors.primary,
    danger: t.colors.danger,
    ok: t.colors.ok,
    onPrimary: t.colors.onPrimary,
  }[tone];
  return (
    <RNText
      numberOfLines={numberOfLines}
      accessibilityRole={accessibilityRole}
      maxFontSizeMultiplier={maxFontSizeMultiplier}
      style={[t.typography[variant], { color: color ?? toneColor, textAlign: align }, style]}
    >
      {children}
    </RNText>
  );
}

export function Title({ children }: { children: ReactNode }) {
  return (
    <Text variant="title" accessibilityRole="header">
      {children}
    </Text>
  );
}

export function Body({ children, muted }: { children: ReactNode; muted?: boolean }) {
  return <Text tone={muted ? 'muted' : 'default'}>{children}</Text>;
}

export function ErrorText({ children }: { children: ReactNode }) {
  const t = useTheme();
  if (!children) return null;
  return (
    <View
      style={[styles.errorBox, { backgroundColor: t.colors.dangerSoft }]}
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
    >
      <Ionicons name="alert-circle" size={18} color={t.colors.danger} />
      <Text variant="label" tone="danger" style={styles.flex}>
        {children}
      </Text>
    </View>
  );
}

// ---------------------------------------------------------------- layout

export function Screen({
  children,
  scroll = true,
  padded = true,
}: {
  children: ReactNode;
  scroll?: boolean;
  padded?: boolean;
}) {
  const t = useTheme();
  const content = [padded && styles.content];
  return (
    <SafeAreaView
      style={[styles.flex, { backgroundColor: t.colors.background }]}
      edges={['bottom', 'left', 'right']}
    >
      {scroll ? (
        <KeyboardAware>
          <ScrollView
            contentContainerStyle={content}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="interactive"
          >
            {children}
          </ScrollView>
        </KeyboardAware>
      ) : (
        <View style={[styles.flex, ...content]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

export function Card({
  children,
  style,
  onPress,
  accessibilityLabel,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  accessibilityLabel?: string;
}) {
  const t = useTheme();
  const face = (
    <View
      style={[styles.card, { backgroundColor: t.colors.surface, borderColor: t.colors.border }]}
    >
      {children}
    </View>
  );
  if (!onPress) {
    return <View style={style}>{face}</View>;
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={() => {
        haptics.tap();
        onPress();
      }}
      style={style}
    >
      {({ pressed }) => (
        <Raised radius={radius.lg} base={surfaceBase(t)} pressed={pressed}>
          {face}
        </Raised>
      )}
    </Pressable>
  );
}

export function Section({
  title,
  footer,
  children,
}: {
  title?: string;
  footer?: string;
  children: ReactNode;
}) {
  const t = useTheme();
  return (
    <View style={styles.section}>
      {title ? (
        <Text variant="overline" tone="subtle" style={styles.sectionTitle}>
          {title}
        </Text>
      ) : null}
      <View
        style={[
          styles.sectionBody,
          { backgroundColor: t.colors.surface, borderColor: t.colors.border },
        ]}
      >
        {children}
      </View>
      {footer ? (
        <Text variant="caption" tone="subtle" style={styles.sectionTitle}>
          {footer}
        </Text>
      ) : null}
    </View>
  );
}

export function Divider({ inset = 0 }: { inset?: number }) {
  const t = useTheme();
  return (
    <View style={[styles.divider, { backgroundColor: t.colors.divider, marginLeft: inset }]} />
  );
}

// ---------------------------------------------------------------- actions

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'md' | 'lg' | 'sm';
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  /** Fully rounded ends, for a screen's single main action. */
  pill?: boolean;
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'lg',
  icon,
  loading,
  disabled,
  fullWidth = true,
  pill = false,
}: ButtonProps) {
  const t = useTheme();
  const corner = pill || size === 'sm' ? radius.pill : radius.md;
  const isDisabled = disabled || loading;
  const fg = {
    primary: t.colors.onPrimary,
    secondary: t.colors.text,
    ghost: t.colors.primary,
    danger: t.colors.onDanger,
  }[variant];
  const height = { sm: 36, md: 44, lg: 52 }[size];
  const inner = loading ? (
    <ActivityIndicator color={fg} />
  ) : (
    <View style={styles.row}>
      {icon ? <Ionicons name={icon} size={size === 'sm' ? 16 : 20} color={fg} /> : null}
      <Text variant={size === 'sm' ? 'label' : 'bodyStrong'} color={fg}>
        {label}
      </Text>
    </View>
  );
  const base =
    variant === 'primary'
      ? colorBase(t.colors.gradient[1])
      : variant === 'danger'
        ? colorBase(t.colors.danger)
        : variant === 'secondary'
          ? surfaceBase(t)
          : null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!isDisabled, busy: !!loading }}
      onPress={() => {
        haptics.tap();
        onPress();
      }}
      disabled={isDisabled}
      style={[!fullWidth && styles.selfStart, isDisabled && styles.disabled]}
    >
      {({ pressed }) => (
        <Raised
          radius={corner}
          base={base}
          edge={base ? (size === 'sm' ? 2 : EDGE) : 0}
          pressed={pressed && !!base}
        >
          <View
            style={[
              styles.button,
              { minHeight: height, borderRadius: corner },
              variant === 'secondary' && {
                backgroundColor: t.colors.surface,
                borderWidth: 1,
                borderColor: t.colors.border,
              },
              variant === 'danger' && { backgroundColor: t.colors.danger },
              variant === 'ghost' && { backgroundColor: 'transparent' },
              pressed && !base && styles.pressed,
            ]}
          >
            {variant === 'primary' ? (
              <LinearGradient
                colors={t.colors.gradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={[StyleSheet.absoluteFill, { borderRadius: corner }]}
              />
            ) : null}
            {variant === 'primary' || variant === 'danger' ? <Gloss radius={corner} /> : null}
            {inner}
          </View>
        </Raised>
      )}
    </Pressable>
  );
}

/** Round icon button. `floating` puts it on a blurred, shadowed disc for use over the map. */
export function IconButton({
  icon,
  label,
  onPress,
  size = 44,
  floating,
  tone = 'default',
  badge,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  size?: number;
  floating?: boolean;
  tone?: 'default' | 'primary' | 'danger';
  badge?: number;
}) {
  const t = useTheme();
  const fg =
    tone === 'primary' ? t.colors.onPrimary : tone === 'danger' ? t.colors.danger : t.colors.text;
  const bg = tone === 'primary' ? t.colors.primary : floating ? 'transparent' : t.colors.surfaceAlt;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      onPress={() => {
        haptics.tap();
        onPress();
      }}
      style={({ pressed }) => [
        styles.iconButton,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: bg },
        floating && t.shadows.md,
        pressed && styles.pressed,
      ]}
    >
      {floating && tone !== 'primary' ? (
        <BlurView
          intensity={60}
          tint={t.scheme === 'dark' ? 'dark' : 'light'}
          style={[StyleSheet.absoluteFill, styles.iconBlur, { borderRadius: size / 2 }]}
        />
      ) : null}
      <Ionicons name={icon} size={size * 0.48} color={fg} />
      {badge ? <CountBadge count={badge} style={styles.iconBadge} /> : null}
    </Pressable>
  );
}

export function CountBadge({ count, style }: { count: number; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  if (count <= 0) return null;
  return (
    <View
      style={[styles.countBadge, { backgroundColor: t.colors.danger }, style]}
      accessibilityLabel={`${count} sin leer`}
    >
      <Text variant="caption" color={t.colors.onDanger} style={styles.countText}>
        {count > 99 ? '99+' : String(count)}
      </Text>
    </View>
  );
}

export function Badge({
  label,
  tone = 'neutral',
  icon,
}: {
  label: string;
  tone?: 'neutral' | 'primary' | 'ok' | 'warn' | 'danger';
  icon?: IconName;
}) {
  const t = useTheme();
  const [bg, fg] = {
    neutral: [t.colors.surfaceAlt, t.colors.muted],
    primary: [t.colors.primarySoft, t.colors.primary],
    ok: [t.colors.okSoft, t.colors.ok],
    warn: [t.colors.warnSoft, t.colors.warn],
    danger: [t.colors.dangerSoft, t.colors.danger],
  }[tone];
  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      {icon ? <Ionicons name={icon} size={13} color={fg} /> : null}
      <Text variant="caption" color={fg} style={styles.badgeText}>
        {label}
      </Text>
    </View>
  );
}

// ---------------------------------------------------------------- lists

export function ListRow({
  title,
  subtitle,
  icon,
  iconColor,
  left,
  right,
  value,
  onPress,
  destructive,
  chevron = !!onPress,
}: {
  title: string;
  subtitle?: string;
  icon?: IconName;
  iconColor?: string;
  left?: ReactNode;
  right?: ReactNode;
  value?: string;
  onPress?: () => void;
  destructive?: boolean;
  chevron?: boolean;
}) {
  const t = useTheme();
  const tint = destructive ? t.colors.danger : (iconColor ?? t.colors.primary);
  const body = (
    <>
      {left ??
        (icon ? (
          <View
            style={[
              styles.rowIcon,
              { backgroundColor: destructive ? t.colors.dangerSoft : t.colors.primarySoft },
            ]}
          >
            <Ionicons name={icon} size={18} color={tint} />
          </View>
        ) : null)}
      <View style={styles.flex}>
        <Text variant="label" tone={destructive ? 'danger' : 'default'} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="caption" tone="muted" numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {value ? (
        <Text variant="label" tone="subtle" numberOfLines={1}>
          {value}
        </Text>
      ) : null}
      {right}
      {chevron ? <Ionicons name="chevron-forward" size={18} color={t.colors.subtle} /> : null}
    </>
  );
  if (!onPress) return <View style={styles.listRow}>{body}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={subtitle ? `${title}. ${subtitle}` : title}
      onPress={() => {
        haptics.tap();
        onPress();
      }}
      style={({ pressed }) => [styles.listRow, pressed && { backgroundColor: t.colors.surfaceAlt }]}
    >
      {body}
    </Pressable>
  );
}

export function SwitchRow({
  title,
  subtitle,
  icon,
  value,
  onValueChange,
  disabled,
}: {
  title: string;
  subtitle?: string;
  icon?: IconName;
  value: boolean;
  onValueChange: (v: boolean) => void;
  disabled?: boolean;
}) {
  const t = useTheme();
  return (
    <ListRow
      title={title}
      subtitle={subtitle}
      icon={icon}
      chevron={false}
      right={
        <Switch
          accessibilityLabel={title}
          value={value}
          disabled={disabled}
          onValueChange={(v) => {
            haptics.tap();
            onValueChange(v);
          }}
          trackColor={{ true: t.colors.primary, false: t.colors.border }}
          thumbColor={Platform.OS === 'android' ? t.colors.surface : undefined}
        />
      }
    />
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: readonly { value: T; label: string; icon?: IconName }[];
  value: T;
  onChange: (v: T) => void;
  label: string;
}) {
  const t = useTheme();
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      style={[styles.segmented, { backgroundColor: t.colors.surfaceAlt }]}
    >
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            accessibilityLabel={o.label}
            onPress={() => {
              haptics.tap();
              onChange(o.value);
            }}
            style={styles.segmentSlot}
          >
            <Raised radius={radius.sm + 2} base={selected ? surfaceBase(t) : null} edge={2}>
              <View style={[styles.segment, selected && { backgroundColor: t.colors.surface }]}>
                {o.icon ? (
                  <Ionicons
                    name={o.icon}
                    size={16}
                    color={selected ? t.colors.primary : t.colors.muted}
                  />
                ) : null}
                <Text variant="label" color={selected ? t.colors.text : t.colors.muted}>
                  {o.label}
                </Text>
              </View>
            </Raised>
          </Pressable>
        );
      })}
    </View>
  );
}

// ---------------------------------------------------------------- inputs

export function Field({
  label,
  icon,
  hint,
  error,
  style,
  ...props
}: TextInputProps & { label: string; icon?: IconName; hint?: string; error?: string }) {
  const t = useTheme();
  return (
    <View style={styles.field}>
      <Text variant="label">{label}</Text>
      <View
        style={[
          styles.inputBox,
          {
            backgroundColor: t.colors.surface,
            borderColor: error ? t.colors.danger : t.colors.border,
          },
        ]}
      >
        {icon ? <Ionicons name={icon} size={18} color={t.colors.subtle} /> : null}
        <TextInput
          accessibilityLabel={label}
          accessibilityHint={hint}
          placeholderTextColor={t.colors.subtle}
          selectionColor={t.colors.primary}
          style={[styles.input, { color: t.colors.text }, style]}
          {...props}
        />
      </View>
      {error ? (
        <Text variant="caption" tone="danger">
          {error}
        </Text>
      ) : hint ? (
        <Text variant="caption" tone="subtle">
          {hint}
        </Text>
      ) : null}
    </View>
  );
}

// ---------------------------------------------------------------- people

/** Soft shadow in the ring's own color, so a ring reads as lit rather than outlined. */
function ringShadow(color: string, size: number): ViewStyle {
  return {
    borderRadius: size / 2,
    shadowColor: color,
    shadowOpacity: 0.35,
    shadowRadius: size * 0.12,
    shadowOffset: { width: 0, height: size * 0.05 },
    elevation: 3,
  };
}

export function Avatar({
  name,
  url,
  emoji,
  color,
  size = 44,
  ring,
  status,
}: {
  name: string;
  url: string | null;
  /** Shown on the member color when there is no photo (v2 profile). */
  emoji?: string | null;
  color: string;
  size?: number;
  /**
   * Gradient ring in the member's color (light highlight to deep shade), a thin gap in the
   * surface color and a soft tinted shadow. Grey when the status is stale or off.
   */
  ring?: boolean;
  /** Status badge: online (green), stale (amber, clock) or off (grey, pause). */
  status?: 'live' | 'stale' | 'off';
}) {
  const t = useTheme();
  const muted = status === 'stale' || status === 'off';
  const ringColor = muted ? t.colors.subtle : color;
  const stroke = ring ? Math.max(2.5, Math.round(size * 0.065 * 2) / 2) : 0;
  const gap = ring ? Math.max(2, Math.round(size * 0.045)) : 0;
  const inner = size - 2 * (stroke + gap);
  const dot = Math.max(12, Math.round(size * 0.3));
  const dotColor =
    status === 'live' ? t.colors.ok : status === 'stale' ? t.colors.warn : t.colors.subtle;
  const dotIcon = status === 'stale' ? 'time' : status === 'off' ? 'pause' : null;
  const art = avatarArt(emoji);
  const artBg = avatarBackground(emoji);
  const face = (
    <View style={[styles.fill, { width: inner, height: inner }]}>
      {url ? (
        <Image source={{ uri: url }} style={styles.fill} contentFit="cover" transition={150} />
      ) : (
        <LinearGradient
          colors={
            art && artBg
              ? [artBg[0], artBg[1]]
              : [mix(color, '#FFFFFF', 0.18), mix(color, '#000000', 0.12)]
          }
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.fill, styles.center]}
        >
          {art ? (
            <Image source={art} style={styles.fill} contentFit="cover" />
          ) : emoji && !emoji.startsWith('av:') ? (
            <RNText style={{ fontSize: inner * 0.52 }} allowFontScaling={false}>
              {emoji}
            </RNText>
          ) : (
            <RNText
              style={{ color: '#FFFFFF', fontFamily: fontFamily.bold, fontSize: inner * 0.38 }}
              allowFontScaling={false}
            >
              {initials(name)}
            </RNText>
          )}
        </LinearGradient>
      )}
    </View>
  );
  return (
    <View
      style={[{ width: size, height: size }, styles.center]}
      accessibilityLabel={`Foto de ${name}`}
    >
      {ring && status === 'live' ? (
        <View style={[styles.round, ringShadow(ringColor, size)]}>
          <SpinRing
            size={size}
            stroke={stroke}
            colors={spinStops(ringColor)}
            gapColor={t.colors.surface}
            duration={7000}
          >
            {face}
          </SpinRing>
        </View>
      ) : ring ? (
        <LinearGradient
          colors={ringStops(ringColor)}
          start={{ x: 0.1, y: 0 }}
          end={{ x: 0.9, y: 1 }}
          style={[
            styles.center,
            { width: size, height: size, borderRadius: size / 2 },
            ringShadow(ringColor, size),
          ]}
        >
          <View
            style={[
              styles.center,
              {
                width: size - 2 * stroke,
                height: size - 2 * stroke,
                borderRadius: size / 2,
                backgroundColor: t.colors.surface,
              },
            ]}
          >
            {face}
          </View>
        </LinearGradient>
      ) : (
        face
      )}
      {status ? (
        <View
          style={[
            styles.statusDot,
            styles.center,
            {
              width: dot,
              height: dot,
              borderRadius: dot / 2,
              backgroundColor: dotColor,
              borderColor: t.colors.surface,
              right: ring ? stroke * 0.2 : 0,
              bottom: ring ? stroke * 0.2 : 0,
            },
          ]}
        >
          {dotIcon && dot >= 14 ? (
            <Ionicons name={dotIcon} size={dot * 0.55} color="#FFFFFF" />
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

// ---------------------------------------------------------------- feedback

export function Loading({ label = 'Cargando' }: { label?: string }) {
  const t = useTheme();
  return (
    <View style={[styles.flex, styles.center, { backgroundColor: t.colors.background }]}>
      <ActivityIndicator size="large" color={t.colors.primary} accessibilityLabel={label} />
    </View>
  );
}

export function EmptyState({
  icon,
  illustration,
  title,
  body,
  action,
}: {
  icon: IconName;
  /** Product illustration shown instead of the icon badge. */
  illustration?: IllustrationName;
  title: string;
  body?: string;
  action?: ReactNode;
}) {
  return (
    <View style={styles.empty}>
      {illustration ? (
        <Illustration name={illustration} height={200} maxWidth={320} style={styles.emptyArt} />
      ) : (
        <HeroIcon icon={icon} />
      )}
      <Text variant="heading" align="center">
        {title}
      </Text>
      {body ? (
        <Text tone="muted" align="center">
          {body}
        </Text>
      ) : null}
      {action ? <View style={styles.emptyAction}>{action}</View> : null}
    </View>
  );
}

type ErrorCopy = {
  icon: IconName;
  /** Draw a slash over the icon (Ionicons has no "wifi off"). */
  slashed?: boolean;
  /** 3D art for this case; without it the animated icon badge stands in. */
  art?: IllustrationName;
  title: string;
  /** One line under the title; the generic case shows the mapped error message instead. */
  body?: string;
  /** Why it may have happened, in smaller type; left out when the body already says it. */
  detail?: string;
};

const ERROR_COPY: Record<ErrorKind, ErrorCopy> = {
  offline: {
    icon: 'wifi',
    art: 'errorOffline',
    slashed: true,
    title: 'Sin conexión',
    body: 'Revisa tu internet.',
    detail: 'Esta pantalla se actualizará sola cuando vuelva la conexión.',
  },
  session: {
    icon: 'key',
    art: 'errorSession',
    title: 'Tu sesión caducó',
    body: 'Vuelve a iniciar sesión.',
    detail: 'Por seguridad, las sesiones caducan después de un tiempo.',
  },
  permission: {
    icon: 'lock-closed',
    art: 'errorPermission',
    title: 'Sin acceso',
    body: 'Ya no puedes ver este contenido.',
    detail: 'Es posible que no tengas permisos o que el contenido ya no esté disponible.',
  },
  server: {
    icon: 'server',
    art: 'errorServer',
    title: 'Servicio no disponible',
    body: 'Estamos presentando algunas dificultades. Suele volver en un momento.',
  },
  generic: {
    icon: 'alert-circle',
    art: 'errorGeneric',
    title: 'No se pudo cargar',
    detail: 'Si vuelve a pasar, cierra y abre la app.',
  },
};

/**
 * Full-height state for a screen whose data failed to load: explains the cause in plain words
 * and offers a retry. Use it only when there is nothing cached to show; with stale data on
 * screen, an inline ErrorText is enough.
 */
export function ErrorState({
  error,
  onRetry,
  title,
  secondary,
}: {
  error: unknown;
  onRetry?: () => unknown;
  title?: string;
  /** A second action that still works without this data (e.g. "Nuevo chat"), under Reintentar. */
  secondary?: { label: string; icon: IconName; onPress: () => void };
}) {
  const [busy, setBusy] = useState(false);
  const kind = errorKind(error);
  const copy = ERROR_COPY[kind];
  return (
    <View style={[styles.empty, styles.errorWrap]} accessibilityLiveRegion="polite">
      {copy.art ? (
        <Illustration name={copy.art} height={160} maxWidth={260} style={styles.emptyArt} />
      ) : (
        <HeroIcon icon={copy.icon} size={88} slashed={copy.slashed} sparks />
      )}
      <Text variant="title" align="center" accessibilityRole="header">
        {title ?? copy.title}
      </Text>
      <Text align="center" tone={copy.detail ? undefined : 'muted'} style={styles.errorBody}>
        {copy.body ?? toUserMessage(error)}
      </Text>
      {copy.detail ? (
        <Text variant="caption" tone="muted" align="center" style={styles.errorDetail}>
          {copy.detail}
        </Text>
      ) : null}
      {onRetry ? (
        <View style={styles.errorAction}>
          <Button
            label="Reintentar"
            icon="refresh"
            pill
            loading={busy}
            onPress={() => {
              setBusy(true);
              void Promise.resolve(onRetry()).finally(() => setBusy(false));
            }}
          />
          {secondary ? (
            <Button
              label={secondary.label}
              icon={secondary.icon}
              variant="secondary"
              pill
              onPress={secondary.onPress}
            />
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

/**
 * The badge at the top of a screen or empty state: location waves that keep travelling outward
 * from a lit gradient disc with a white icon, so every hero reads as part of the same family.
 */
export function HeroIcon({
  icon,
  size = 76,
  slashed,
  sparks,
}: {
  icon: IconName;
  size?: number;
  /** A white slash across the icon, for "off" states. */
  slashed?: boolean;
  /** Two small accent strokes at the upper right, as on the error screens. */
  sparks?: boolean;
}) {
  const t = useTheme();
  const dark = t.scheme === 'dark';
  const p = t.colors.primary;
  const outer = size + 64;
  return (
    <View
      style={[styles.center, { width: outer, height: outer }]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Glow size={outer * 1.1} color={p} strength={dark ? 1.3 : 0.9} />
      <Ripples
        size={outer}
        color={p}
        count={3}
        duration={3400}
        from={size / outer}
        stroke={1.5}
        fill={dark ? 0.07 : 0.05}
        maxOpacity={dark ? 0.75 : 0.55}
      />
      <LinearGradient
        colors={t.colors.gradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[
          styles.center,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
          },
        ]}
      >
        {/* Gloss: a soft highlight on the upper half makes the disc read as a lit sphere. */}
        <LinearGradient
          colors={['rgba(255,255,255,0.32)', 'rgba(255,255,255,0)']}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 0.6 }}
          style={[StyleSheet.absoluteFill, { borderRadius: size / 2 }]}
        />
        <Ionicons name={icon} size={Math.round(size * 0.44)} color="#FFFFFF" />
        {slashed ? (
          <View
            style={[
              styles.slash,
              { width: Math.round(size * 0.5), height: Math.max(3, Math.round(size / 22)) },
            ]}
          />
        ) : null}
      </LinearGradient>
      {sparks ? (
        <>
          <View
            style={[
              styles.spark,
              {
                backgroundColor: t.colors.accent,
                top: outer / 2 - size / 2 - 18,
                left: outer / 2 + size / 2 - 4,
                transform: [{ rotate: '30deg' }],
              },
            ]}
          />
          <View
            style={[
              styles.spark,
              {
                backgroundColor: t.colors.accent,
                top: outer / 2 - size / 2 - 2,
                left: outer / 2 + size / 2 + 12,
                transform: [{ rotate: '60deg' }],
              },
            ]}
          />
        </>
      ) : null}
    </View>
  );
}

/** Pulsing placeholder block while content loads. */
export function Skeleton({
  width,
  height = 16,
  rounded = radius.sm,
}: {
  width: ViewStyle['width'];
  height?: number;
  rounded?: number;
}) {
  const t = useTheme();
  const [opacity] = useState(() => new Animated.Value(0.5));
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.5, duration: 700, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);
  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width,
        height,
        borderRadius: rounded,
        backgroundColor: t.colors.surfaceAlt,
        opacity,
      }}
    />
  );
}

export function Icon({
  name,
  size = 20,
  color,
}: {
  name: IconName;
  size?: number;
  color?: string;
}) {
  const t = useTheme();
  return <Ionicons name={name} size={size} color={color ?? t.colors.text} />;
}

const styles = StyleSheet.create({
  slash: {
    position: 'absolute',
    borderRadius: 2,
    backgroundColor: '#FFFFFF',
    transform: [{ rotate: '45deg' }],
  },
  spark: { position: 'absolute', width: 6, height: 18, borderRadius: 3, opacity: 0.85 },
  flex: { flex: 1 },
  fill: { width: '100%', height: '100%', borderRadius: 999, overflow: 'hidden' },
  center: { alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  content: { padding: spacing.lg, gap: spacing.md },
  pressed: { opacity: 0.85, transform: [{ scale: 0.98 }] },
  disabled: { opacity: 0.5 },
  selfStart: { alignSelf: 'flex-start' },
  errorBox: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'flex-start',
    padding: spacing.md - 4,
    borderRadius: radius.md,
  },
  card: {
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: StyleSheet.hairlineWidth,
    gap: spacing.sm,
  },
  section: { gap: spacing.sm },
  sectionTitle: { paddingHorizontal: spacing.xs },
  sectionBody: {
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  divider: { height: StyleSheet.hairlineWidth },
  button: {
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  iconButton: { alignItems: 'center', justifyContent: 'center' },
  iconBlur: { overflow: 'hidden' },
  iconBadge: { position: 'absolute', top: -4, right: -4 },
  countBadge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countText: { fontFamily: fontFamily.bold, fontSize: 11, lineHeight: 14 },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.pill,
    alignSelf: 'flex-start',
  },
  badgeText: { fontFamily: fontFamily.semibold },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md - 4,
    minHeight: 56,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
  },
  rowIcon: {
    width: 32,
    height: 32,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmented: { flexDirection: 'row', padding: 3, borderRadius: radius.md, gap: 3 },
  segmentSlot: { flex: 1 },
  segment: {
    flexDirection: 'row',
    gap: 6,
    minHeight: 38,
    borderRadius: radius.sm + 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  field: { gap: spacing.xs + 2 },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 52,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
  },
  input: { flex: 1, fontSize: 16, fontFamily: fontFamily.regular, paddingVertical: spacing.sm },
  round: { alignItems: 'center', justifyContent: 'center' },
  statusDot: { position: 'absolute', right: 0, bottom: 0, borderWidth: 2 },
  empty: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.lg,
  },
  halo: { position: 'absolute', borderWidth: StyleSheet.hairlineWidth, borderColor: 'transparent' },
  emptyArt: { marginBottom: spacing.xs },
  emptyAction: { marginTop: spacing.md, alignSelf: 'stretch' },
  errorWrap: { paddingHorizontal: spacing.xs, paddingTop: spacing.lg },
  errorBody: { maxWidth: 340 },
  errorDetail: { maxWidth: 300, fontSize: 14, lineHeight: 20 },
  errorAction: {
    marginTop: spacing.lg,
    alignSelf: 'stretch',
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
  },
});
