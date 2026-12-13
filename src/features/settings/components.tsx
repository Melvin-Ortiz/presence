import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, Switch, View } from 'react-native';

import { Avatar, Icon, Skeleton, Text, type IconName } from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { IdentityHeader, PresenceChip } from '@/ui/IdentityHeader';
import { Tile } from '@/ui/depth';
import { fontFamily, radius, spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

const PROFILE_HEADER = {
  light: require('../../../assets/images/headers/header-profile.webp') as number,
  dark: require('../../../assets/images/headers/header-profile-dark.webp') as number,
};

/** Group title with its icon and a hairline that runs to the edge (mockup "Ajustes"). */
export function SettingsSection({
  title,
  icon,
  children,
}: {
  title: string;
  icon: IconName;
  children: ReactNode;
}) {
  const t = useTheme();
  return (
    <View style={styles.section}>
      <View style={styles.sectionHead} accessibilityRole="header" accessible>
        <Icon name={icon} size={20} color={t.colors.text} />
        <Text variant="subheading">{title}</Text>
        <View style={[styles.sectionLine, { backgroundColor: t.colors.border }]} />
      </View>
      {children}
    </View>
  );
}

/** White (or raised, in dark) card that holds rows separated by inset hairlines. */
export function SettingsCard({ children }: { children: ReactNode }) {
  return <Tile style={styles.card}>{children}</Tile>;
}

/** Hairline between rows, aligned with the row text (not with the icon). */
export function RowDivider() {
  const t = useTheme();
  return <View style={[styles.divider, { backgroundColor: t.colors.divider }]} />;
}

type RowTone = 'default' | 'danger';

function RowIcon({ icon, tone, color }: { icon: IconName; tone: RowTone; color?: string }) {
  const t = useTheme();
  return (
    <View
      style={[
        styles.icon,
        { backgroundColor: tone === 'danger' ? t.colors.dangerSoft : t.colors.primarySoft },
      ]}
    >
      <Icon
        name={icon}
        size={22}
        color={color ?? (tone === 'danger' ? t.colors.danger : t.colors.primary)}
      />
    </View>
  );
}

function RowText({
  title,
  subtitle,
  subtitleColor,
  tone,
}: {
  title: string;
  subtitle?: string;
  subtitleColor?: string;
  tone: RowTone;
}) {
  return (
    <View style={styles.text}>
      <Text
        variant="bodyStrong"
        tone={tone === 'danger' ? 'danger' : 'default'}
        style={styles.title}
      >
        {title}
      </Text>
      {subtitle ? (
        <Text variant="caption" tone="muted" color={subtitleColor} numberOfLines={3}>
          {subtitle}
        </Text>
      ) : null}
    </View>
  );
}

/**
 * Settings row: the whole row is the touch target. With `onPress` it shows a chevron;
 * without it, it is informative (for example the account email).
 */
export function SettingsRow({
  icon,
  title,
  subtitle,
  subtitleColor,
  value,
  onPress,
  tone = 'default',
  iconColor,
  right,
  hint,
}: {
  icon: IconName;
  title: string;
  subtitle?: string;
  subtitleColor?: string;
  value?: string;
  onPress?: () => void;
  tone?: RowTone;
  iconColor?: string;
  right?: ReactNode;
  hint?: string;
}) {
  const t = useTheme();
  const body = (
    <>
      <RowIcon icon={icon} tone={tone} color={iconColor} />
      <RowText title={title} subtitle={subtitle} subtitleColor={subtitleColor} tone={tone} />
      {value ? (
        <Text variant="label" tone="subtle" numberOfLines={1}>
          {value}
        </Text>
      ) : null}
      {right}
      {onPress ? (
        <Icon
          name="chevron-forward"
          size={20}
          color={tone === 'danger' ? t.colors.danger : t.colors.subtle}
        />
      ) : null}
    </>
  );
  const label = [title, subtitle, value].filter(Boolean).join('. ');
  if (!onPress) {
    return (
      <View style={styles.row} accessible accessibilityLabel={label}>
        {body}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      onPress={() => {
        haptics.tap();
        onPress();
      }}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: t.colors.surfaceAlt }]}
    >
      {body}
    </Pressable>
  );
}

/** Row with a switch; tapping anywhere on the row flips it, and it announces its value. */
export function SettingsSwitchRow({
  icon,
  title,
  subtitle,
  value,
  onValueChange,
  disabled,
}: {
  icon: IconName;
  title: string;
  subtitle?: string;
  value: boolean;
  onValueChange: (v: boolean) => void;
  disabled?: boolean;
}) {
  const t = useTheme();
  const flip = (v: boolean) => {
    haptics.tap();
    onValueChange(v);
  };
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={subtitle ? `${title}. ${subtitle}` : title}
      accessibilityState={{ checked: value, disabled: !!disabled }}
      disabled={disabled}
      onPress={() => flip(!value)}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: t.colors.surfaceAlt }]}
    >
      <RowIcon icon={icon} tone="default" />
      <RowText title={title} subtitle={subtitle} tone="default" />
      <Switch
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
        value={value}
        disabled={disabled}
        onValueChange={flip}
        trackColor={{ true: t.colors.primary, false: t.colors.border }}
        thumbColor={Platform.OS === 'android' ? '#FFFFFF' : undefined}
        ios_backgroundColor={t.colors.border}
        style={styles.switch}
      />
    </Pressable>
  );
}

/** Sistema / Claro / Oscuro: three equal segments; the active one is raised and outlined. */
export function ThemeSelector<T extends string>({
  options,
  value,
  onChange,
}: {
  options: readonly { value: T; label: string; icon: IconName }[];
  value: T;
  onChange: (v: T) => void;
}) {
  const t = useTheme();
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel="Tema"
      style={[styles.segmented, { backgroundColor: t.colors.surfaceAlt }]}
    >
      {options.map((o) => {
        const selected = o.value === value;
        const fg = selected ? t.colors.primary : t.colors.muted;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            accessibilityLabel={`Tema ${o.label}`}
            onPress={() => {
              if (selected) return;
              haptics.tap();
              onChange(o.value);
            }}
            style={[
              styles.segment,
              selected && [
                { backgroundColor: t.colors.surface, borderColor: t.colors.primary },
                t.shadows.sm,
              ],
            ]}
          >
            <Icon name={o.icon} size={20} color={fg} />
            <Text
              variant="label"
              color={selected ? t.colors.primary : t.colors.muted}
              numberOfLines={1}
              maxFontSizeMultiplier={1.3}
              style={selected ? styles.segmentOn : undefined}
            >
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Hero card at the top: the whole card opens the profile editor. */
/**
 * Identity header of Ajustes: who you are (photo, name, status line), your presence state and
 * whether you are sharing your location, over the shared IdentityHeader wash.
 */
export function ProfileHeroCard({
  name,
  statusText,
  sharing,
  sharingLabel,
  avatar,
  loading,
  onPress,
  bleed,
}: {
  name: string;
  statusText: string | null;
  sharing: boolean;
  sharingLabel: string;
  avatar: {
    url: string | null;
    emoji?: string | null;
    color: string;
    status?: 'live' | 'stale' | 'off';
  };
  loading: boolean;
  onPress: () => void;
  bleed?: number;
}) {
  const t = useTheme();
  return (
    // The art sits behind the profile row, at its height, as a soft backdrop: no empty band
    // above the photo and nothing floating apart from it.
    <IdentityHeader
      bleed={bleed}
      contentTop={spacing.lg}
      backdrop={
        <Image
          source={t.scheme === 'dark' ? PROFILE_HEADER.dark : PROFILE_HEADER.light}
          contentFit="cover"
          contentPosition="right top"
          style={StyleSheet.absoluteFill}
        />
      }
    >
      {loading ? (
        <View style={styles.idRow}>
          <Skeleton width={96} height={96} rounded={48} />
          <View style={styles.text}>
            <Skeleton width="60%" height={24} />
            <View style={styles.gap} />
            <Skeleton width="80%" height={14} />
          </View>
        </View>
      ) : (
        <View style={styles.idRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Tu perfil: ${name}`}
            accessibilityHint="Editar nombre, foto, estado y color"
            onPress={() => {
              haptics.tap();
              onPress();
            }}
            style={({ pressed }) => [styles.idAvatar, pressed && styles.pressed]}
          >
            <Avatar
              name={name}
              url={avatar.url}
              emoji={avatar.emoji}
              color={avatar.color}
              size={92}
              ring
              status={avatar.status}
            />
          </Pressable>
          <View style={styles.idText}>
            <Text variant="heading" style={styles.idName}>
              {name}
            </Text>
            {statusText ? (
              <Text variant="caption" tone="muted" numberOfLines={2}>
                {statusText}
              </Text>
            ) : null}
            <View style={styles.idActions}>
              <PresenceChip live={sharing} label={sharingLabel} />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Editar perfil"
                onPress={() => {
                  haptics.tap();
                  onPress();
                }}
                style={({ pressed }) => [
                  styles.idEdit,
                  { backgroundColor: t.colors.surface, borderColor: t.colors.border },
                  pressed && styles.pressed,
                ]}
              >
                <Icon name="pencil" size={15} color={t.colors.primary} />
                <Text variant="label" color={t.colors.primary}>
                  Editar
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      )}
    </IdentityHeader>
  );
}

const ICON_BOX = 44;

const styles = StyleSheet.create({
  section: { gap: spacing.sm + 4 },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
    paddingHorizontal: 2,
  },
  sectionLine: { flex: 1, height: StyleSheet.hairlineWidth, marginLeft: spacing.xs },
  card: { borderRadius: radius.xl, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: spacing.md + ICON_BOX + 14,
    marginRight: spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: 72,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
  },
  icon: {
    width: ICON_BOX,
    height: ICON_BOX,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1, gap: 2 },
  title: { fontFamily: fontFamily.medium },
  switch: { transform: Platform.OS === 'android' ? [{ scale: 1.1 }] : [] },
  segmented: { flexDirection: 'row', padding: 4, borderRadius: radius.pill, gap: 4 },
  segment: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 48,
    paddingHorizontal: spacing.xs,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  segmentOn: { fontFamily: fontFamily.semibold },
  idRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  idAvatar: {
    borderRadius: 52,
  },
  idText: { flex: 1, gap: 6, alignItems: 'flex-start' },
  idActions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.sm },
  idName: { fontSize: 24, lineHeight: 30 },
  idEdit: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 36,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    marginTop: 2,
  },
  gap: { height: 8 },
  pressed: { opacity: 0.9 },
});
