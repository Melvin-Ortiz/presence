// Parts of the circle detail screen: identity hero, quick stats, invite, members and rename.
// Balanced and factual: everything shown is real data or a real action.
import * as Clipboard from 'expo-clipboard';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  Text as RNText,
  StyleSheet,
  View,
} from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import type { CircleMember } from '@/lib/types';
import { CARD_ICONS } from '@/ui/card-icons';
import { mix, withAlpha } from '@/ui/color';
import { Avatar, Button, Field, Icon, Skeleton, Text, type IconName } from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { IdentityHeader } from '@/ui/IdentityHeader';
import { fontFamily, radius, spacing } from '@/ui/theme';
import { colorBase, Raised } from '@/ui/depth';
import { makeStyles, useTheme } from '@/ui/ThemeProvider';

import { CIRCLE_ART_SOURCE } from './circle-art';
import { CIRCLE_ART, circleArtInfo } from './circle-art-list';
import { formatInviteCode } from './invite-code';
import { circlePhotoUrl } from './api';
import {
  circleInitials,
  EMBLEM_COLORS,
  EMBLEMS,
  emblemLook,
  joinedLabel,
  memberCountLabel,
} from './presentation';

// ---------------------------------------------------------------- hero

/**
 * The circle's own mark (never a member's photo): the photo an admin chose, or its initials on
 * the chosen color or gradient (a stable default per circle).
 */
export function CircleEmblem({
  id,
  name,
  emblem,
  size = 76,
}: {
  id: string;
  name: string;
  emblem?: string | null;
  size?: number;
}) {
  const look = emblemLook(emblem, id);
  const corner = size * 0.32;
  const [a, b] =
    look.kind === 'gradient'
      ? look.colors
      : look.kind === 'solid'
        ? ([look.color, look.color] as const)
        : look.kind === 'art'
          ? (circleArtInfo(look.id)?.tint ?? (['#E0E7FF', '#C7D2FE'] as const))
          : (['#4F46E5', '#7C3AED'] as const);
  return (
    <Raised
      radius={corner}
      base={colorBase(b)}
      edge={Math.max(2, Math.round(size * 0.05))}
      style={{ width: size }}
    >
      {look.kind === 'art' ? (
        <LinearGradient
          colors={circleArtInfo(look.id)?.tint ?? ['#E0E7FF', '#C7D2FE']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.emblem, { width: size, height: size, borderRadius: corner }]}
        >
          <Image
            source={CIRCLE_ART_SOURCE[look.id]}
            contentFit="contain"
            accessibilityIgnoresInvertColors
            style={{ width: size * 0.78, height: size * 0.78 }}
          />
        </LinearGradient>
      ) : look.kind === 'photo' ? (
        <Image
          source={{ uri: circlePhotoUrl(look.path) }}
          contentFit="cover"
          transition={150}
          accessibilityIgnoresInvertColors
          style={{ width: size, height: size, borderRadius: corner }}
        />
      ) : (
        <LinearGradient
          colors={[mix(a, '#FFFFFF', 0.08), b]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.emblem, { width: size, height: size, borderRadius: corner }]}
        >
          <LinearGradient
            colors={['rgba(255,255,255,0.3)', 'rgba(255,255,255,0)']}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 0.6 }}
            style={[StyleSheet.absoluteFill, { borderRadius: corner }]}
          />
          <RNText
            style={{ color: '#FFFFFF', fontFamily: fontFamily.bold, fontSize: size * 0.36 }}
            allowFontScaling={false}
          >
            {circleInitials(name)}
          </RNText>
        </LinearGradient>
      )}
    </Raised>
  );
}

/**
 * Gradients, solid colors and "a photo from your phone" for a circle's emblem. Used when
 * creating the circle and by admins later. `value` is the circles.emblem string (null = auto).
 */
export function EmblemPicker({
  id,
  name,
  value,
  photoLabel,
  onChange,
  onPhoto,
  busy,
}: {
  id: string;
  name: string;
  value: string | null;
  /** Shown on the photo button ("Elegir foto" / "Cambiar foto"). */
  photoLabel: string;
  onChange: (emblem: string | null) => void;
  onPhoto: () => void;
  busy?: boolean;
}) {
  const t = useTheme();
  const options: { key: string; emblem: string | null; label: string }[] = [
    { key: 'auto', emblem: null, label: 'Automático' },
    ...EMBLEMS.map((_, i) => ({ key: `g${i}`, emblem: `g:${i}`, label: `Degradado ${i + 1}` })),
    ...EMBLEM_COLORS.map((c, i) => ({ key: c, emblem: `s:${c}`, label: `Color ${i + 1}` })),
  ];
  const arts = CIRCLE_ART.map((a) => ({ key: `a-${a.id}`, emblem: `a:${a.id}`, label: a.name }));
  return (
    <View style={styles.pickerWrap}>
      <View style={styles.pickerGrid} accessibilityRole="radiogroup">
        {options.map((o) => {
          const selected = (value ?? null) === o.emblem;
          return (
            <Pressable
              key={o.key}
              onPress={() => {
                haptics.tap();
                onChange(o.emblem);
              }}
              disabled={busy}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              accessibilityLabel={o.label}
              style={[
                styles.pickerCell,
                { borderColor: selected ? t.colors.primary : 'transparent' },
              ]}
            >
              <CircleEmblem id={id} name={name} emblem={o.emblem} size={44} />
            </Pressable>
          );
        })}
      </View>
      <Text variant="bodyStrong">Dibujos</Text>
      <View style={styles.pickerGrid} accessibilityRole="radiogroup">
        {arts.map((o) => {
          const selected = (value ?? null) === o.emblem;
          return (
            <Pressable
              key={o.key}
              onPress={() => {
                haptics.tap();
                onChange(o.emblem);
              }}
              disabled={busy}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              accessibilityLabel={o.label}
              style={[
                styles.pickerCell,
                { borderColor: selected ? t.colors.primary : 'transparent' },
              ]}
            >
              <CircleEmblem id={id} name={name} emblem={o.emblem} size={44} />
            </Pressable>
          );
        })}
      </View>
      <Button
        label={photoLabel}
        icon="image-outline"
        variant="secondary"
        size="md"
        loading={busy}
        onPress={onPhoto}
      />
    </View>
  );
}

/** Up to four faces overlapping, then "+N". */
export function AvatarStack({ members, max = 4 }: { members: CircleMember[]; max?: number }) {
  const t = useTheme();
  const shown = members.slice(0, max);
  const extra = members.length - shown.length;
  return (
    <View style={styles.stack} accessibilityElementsHidden>
      {shown.map((m, i) => (
        <View
          key={m.user_id}
          style={[
            styles.stackItem,
            { marginLeft: i === 0 ? 0 : -10, borderColor: t.colors.background },
          ]}
        >
          <Avatar
            name={m.profile?.display_name ?? '?'}
            url={m.profile?.avatar_url ?? null}
            emoji={m.profile?.avatar_emoji}
            color={m.profile?.color ?? t.colors.primary}
            size={30}
          />
        </View>
      ))}
      {extra > 0 ? (
        <View
          style={[
            styles.stackItem,
            styles.more,
            { backgroundColor: t.colors.surfaceAlt, borderColor: t.colors.background },
          ]}
        >
          <Text variant="caption" tone="muted" style={styles.moreText}>
            {`+${extra}`}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

export function CircleHero({
  id,
  name,
  emblem,
  onEditEmblem,
  members,
  onMap,
  onChat,
  chatBusy,
  family = false,
}: {
  id: string;
  name: string;
  family?: boolean;
  emblem?: string | null;
  /** Admins: tapping the emblem opens its picker. */
  onEditEmblem?: () => void;
  members: CircleMember[];
  onMap: () => void;
  onChat: () => void;
  chatBusy: boolean;
}) {
  const t = useTheme();
  return (
    <IdentityHeader art={false}>
      <View style={styles.heroRow}>
        <Pressable
          style={styles.emblemStack}
          onPress={onEditEmblem}
          disabled={!onEditEmblem}
          accessibilityRole={onEditEmblem ? 'button' : undefined}
          accessibilityLabel={onEditEmblem ? 'Cambiar la imagen del círculo' : undefined}
        >
          <CircleEmblem id={id} name={name} emblem={emblem} />
          {onEditEmblem ? (
            <View style={[styles.emblemEdit, { backgroundColor: t.colors.surface }]}>
              <Icon name="camera" size={14} color={t.colors.primary} />
            </View>
          ) : null}
        </Pressable>
        <View style={styles.flex}>
          <Text variant="overline" tone="primary">
            {family ? 'Círculo familiar' : 'Círculo privado'}
          </Text>
          <Text variant="title" numberOfLines={2} accessibilityRole="header">
            {name}
          </Text>
          <View style={styles.countRow}>
            <AvatarStack members={members} />
            <Text variant="caption" tone="muted">
              {memberCountLabel(members.length)}
            </Text>
          </View>
        </View>
      </View>
      <View style={styles.actions}>
        <View style={styles.flex}>
          <Button label="Ver mapa" icon="map" size="md" pill onPress={onMap} />
        </View>
        <View style={styles.flex}>
          <Button
            label="Chat"
            icon="chatbubbles-outline"
            variant="secondary"
            size="md"
            pill
            loading={chatBusy}
            onPress={onChat}
          />
        </View>
      </View>
    </IdentityHeader>
  );
}

export function CircleHeroSkeleton() {
  return (
    <IdentityHeader art={false}>
      <View style={styles.heroRow}>
        <Skeleton width={76} height={76} rounded={24} />
        <View style={[styles.flex, styles.gap]}>
          <Skeleton width={100} height={12} />
          <Skeleton width={160} height={26} />
          <Skeleton width={120} height={14} />
        </View>
      </View>
    </IdentityHeader>
  );
}

// ---------------------------------------------------------------- stats

export type Stat = {
  icon: IconName;
  label: string;
  value: string;
  tone?: string;
  onPress?: () => void;
};

export function StatsRow({ stats }: { stats: Stat[] }) {
  const s = useStyles();
  const t = useTheme();
  return (
    <View style={s.stats}>
      {stats.map((st, i) => {
        const body = (
          <>
            <Icon name={st.icon} size={18} color={st.tone ?? t.colors.primary} />
            <Text variant="bodyStrong" numberOfLines={1} color={st.tone}>
              {st.value}
            </Text>
            <Text variant="caption" tone="muted" numberOfLines={1}>
              {st.label}
            </Text>
          </>
        );
        return (
          <View key={st.label} style={[styles.flex, i > 0 && s.statSep]}>
            {st.onPress ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${st.label}: ${st.value}`}
                onPress={() => {
                  haptics.tap();
                  st.onPress?.();
                }}
                style={({ pressed }) => [s.stat, pressed && styles.pressed]}
              >
                {body}
              </Pressable>
            ) : (
              <View style={s.stat} accessible accessibilityLabel={`${st.label}: ${st.value}`}>
                {body}
              </View>
            )}
          </View>
        );
      })}
    </View>
  );
}

// ---------------------------------------------------------------- invite

/** Admins: one compact card to create, copy, share or revoke the circle's invite code. */
export function InviteCard({
  code,
  expiry,
  busy,
  disabled,
  onCreate,
  onShare,
  onRevoke,
  title = 'Código de invitación',
}: {
  code: string | null;
  expiry: string | null;
  /** Family circles: who the code is for. */
  title?: string;
  busy: boolean;
  disabled: boolean;
  onCreate: () => void;
  onShare: () => void;
  onRevoke: () => void;
}) {
  const s = useStyles();
  const t = useTheme();
  const [copied, setCopied] = useState(false);

  if (!code || !expiry) {
    return (
      <View style={s.card}>
        <View style={styles.inviteRow}>
          <View style={[styles.iconBox, { backgroundColor: t.colors.primarySoft }]}>
            <Image source={CARD_ICONS.invite} style={styles.inviteArt} contentFit="contain" />
          </View>
          <View style={styles.flex}>
            <Text variant="bodyStrong">Invita a alguien</Text>
            <Text variant="caption" tone="muted" numberOfLines={1}>
              Código de un solo uso · 48 h
            </Text>
          </View>
        </View>
        <Button
          label="Crear código"
          icon="key-outline"
          size="md"
          pill
          loading={busy}
          disabled={disabled}
          onPress={onCreate}
        />
      </View>
    );
  }

  const pretty = formatInviteCode(code);
  return (
    <Animated.View entering={FadeIn.duration(200)} style={s.card}>
      <View style={styles.inviteRow}>
        <View
          style={styles.flex}
          accessible
          accessibilityLabel={`${title} ${pretty.split('').join(' ')}. ${expiry}`}
        >
          <Text variant="caption" tone="muted">
            {title}
          </Text>
          <Text variant="display" style={styles.code} numberOfLines={1}>
            {pretty}
          </Text>
          <Text variant="caption" tone="muted" numberOfLines={1}>
            {`${expiry} · un solo uso`}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={copied ? 'Código copiado' : 'Copiar código'}
          hitSlop={6}
          onPress={async () => {
            haptics.tap();
            await Clipboard.setStringAsync(pretty);
            setCopied(true);
            setTimeout(() => setCopied(false), 1600);
          }}
          style={({ pressed }) => [
            styles.copy,
            { backgroundColor: copied ? t.colors.okSoft : t.colors.primarySoft },
            pressed && styles.pressed,
          ]}
        >
          <Icon
            name={copied ? 'checkmark' : 'copy-outline'}
            size={20}
            color={copied ? t.colors.ok : t.colors.primary}
          />
        </Pressable>
      </View>
      <View style={styles.actions}>
        <View style={styles.flex}>
          <Button label="Compartir" icon="share-outline" size="md" pill onPress={onShare} />
        </View>
        <View style={styles.flex}>
          <Button
            label="Revocar"
            icon="close-circle-outline"
            variant="secondary"
            size="md"
            pill
            loading={busy}
            disabled={disabled}
            onPress={onRevoke}
          />
        </View>
      </View>
    </Animated.View>
  );
}

// ---------------------------------------------------------------- members

export function MemberItem({
  member,
  isMe,
  owner,
  badge,
  onPress,
}: {
  member: CircleMember;
  isMe: boolean;
  /** The circle's creator (or whoever inherited it). */
  owner?: boolean;
  /** Family circles: "Tutor" or "Menor" in place of the admin badge. */
  badge?: string | null;
  onPress?: () => void;
}) {
  const t = useTheme();
  const name = member.profile?.display_name ?? 'Persona';
  const admin = member.role === 'admin';
  const body = (
    <>
      <Avatar
        name={name}
        url={member.profile?.avatar_url ?? null}
        emoji={member.profile?.avatar_emoji}
        color={member.profile?.color ?? t.colors.primary}
        size={44}
      />
      <View style={styles.flex}>
        <Text variant="bodyStrong" numberOfLines={1}>
          {isMe ? `${name} (tú)` : name}
        </Text>
        <Text variant="caption" tone="muted" numberOfLines={1}>
          {joinedLabel(member.joined_at)}
        </Text>
      </View>
      {badge ? (
        <View style={[styles.role, { backgroundColor: t.colors.primarySoft }]}>
          <Text variant="caption" color={t.colors.primary} style={styles.roleText}>
            {badge}
          </Text>
        </View>
      ) : admin || owner ? (
        <View style={[styles.role, { backgroundColor: t.colors.primarySoft }]}>
          <Icon name={owner ? 'star' : 'ribbon'} size={12} color={t.colors.primary} />
          <Text variant="caption" color={t.colors.primary} style={styles.roleText}>
            {owner ? 'Creador' : 'Admin'}
          </Text>
        </View>
      ) : null}
      {onPress ? <Icon name="chevron-forward" size={18} color={t.colors.subtle} /> : null}
    </>
  );
  const label = [
    name,
    isMe ? 'tú' : null,
    badge ? badge.toLowerCase() : owner ? 'creador' : admin ? 'administrador' : 'miembro',
  ]
    .filter(Boolean)
    .join(', ');
  return onPress ? (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => {
        haptics.tap();
        onPress();
      }}
      style={({ pressed }) => [styles.member, pressed && { backgroundColor: t.colors.surfaceAlt }]}
    >
      {body}
    </Pressable>
  ) : (
    <View style={styles.member} accessible accessibilityLabel={label}>
      {body}
    </View>
  );
}

/** Short factual privacy card with a link to the full explanation. */
export function CirclePrivacy({
  onMore,
  title = 'Solo este círculo te ve',
  body = 'En pausa, nadie te ve.',
}: {
  onMore: () => void;
  title?: string;
  body?: string;
}) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint="Abre Privacidad y datos"
      onPress={() => {
        haptics.tap();
        onMore();
      }}
      style={({ pressed }) => [
        styles.privacy,
        {
          backgroundColor: withAlpha(t.colors.primary, t.scheme === 'dark' ? 0.14 : 0.07),
          borderColor: withAlpha(t.colors.primary, 0.18),
        },
        pressed && styles.pressed,
      ]}
    >
      <Icon name="shield-checkmark" size={26} color={t.colors.primary} />
      <View style={styles.flex}>
        <Text variant="bodyStrong">{title}</Text>
        <Text variant="caption" tone="muted">
          {body}
        </Text>
      </View>
      <Icon name="chevron-forward" size={18} color={t.colors.primary} />
    </Pressable>
  );
}

// ---------------------------------------------------------------- rename

export function RenameSheet({
  visible,
  name,
  onSave,
  onClose,
}: {
  visible: boolean;
  name: string;
  onSave: (name: string) => Promise<string | null>;
  onClose: () => void;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      {visible ? <RenameBody name={name} onSave={onSave} onClose={onClose} /> : null}
    </Modal>
  );
}

function RenameBody({
  name,
  onSave,
  onClose,
}: {
  name: string;
  onSave: (name: string) => Promise<string | null>;
  onClose: () => void;
}) {
  const s = useStyles();
  const [value, setValue] = useState(name);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const trimmed = value.trim();
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[styles.flex, styles.modalCenter]}
    >
      <Pressable
        style={[StyleSheet.absoluteFill, s.dim]}
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel="Cerrar"
      />
      <View style={s.dialog}>
        <Text variant="heading">Renombrar círculo</Text>
        <Field
          label="Nombre"
          icon="people-outline"
          value={value}
          onChangeText={(v) => {
            setValue(v);
            setError(null);
          }}
          maxLength={40}
          autoFocus
          error={error ?? undefined}
        />
        {error ? (
          <Text variant="caption" tone="danger">
            {error}
          </Text>
        ) : null}
        <View style={styles.actions}>
          <View style={styles.flex}>
            <Button label="Cancelar" variant="secondary" size="md" pill onPress={onClose} />
          </View>
          <View style={styles.flex}>
            <Button
              label="Guardar"
              size="md"
              pill
              loading={saving}
              disabled={trimmed.length === 0 || trimmed === name}
              onPress={async () => {
                setSaving(true);
                const err = await onSave(trimmed);
                setSaving(false);
                if (err) setError(err);
                else onClose();
              }}
            />
          </View>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  gap: { gap: spacing.sm },
  pressed: { opacity: 0.75 },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  emblemStack: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 100,
    paddingBottom: spacing.sm,
  },
  emblem: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  emblemEdit: {
    position: 'absolute',
    right: 6,
    bottom: 4,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickerWrap: { gap: spacing.md },
  pickerGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  pickerCell: { padding: 3, borderRadius: 20, borderWidth: 2 },
  countRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.xs },
  stack: { flexDirection: 'row', alignItems: 'center' },
  stackItem: { borderWidth: 2, borderRadius: 18 },
  more: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
  moreText: { fontFamily: fontFamily.semibold },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg },
  inviteArt: { width: 34, height: 34 },
  inviteRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  code: { letterSpacing: 2, fontFamily: fontFamily.bold },
  copy: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  member: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    minHeight: 64,
  },
  role: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  roleText: { fontFamily: fontFamily.semibold },
  privacy: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
  modalCenter: { justifyContent: 'center', padding: spacing.lg },
});

const useStyles = makeStyles(({ colors, radius: r, shadows, scheme }) => ({
  card: {
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: r.xl,
    backgroundColor: colors.surface,
    borderWidth: scheme === 'dark' ? StyleSheet.hairlineWidth : 0,
    borderColor: colors.border,
    ...(scheme === 'light' ? shadows.sm : {}),
  },
  stats: {
    flexDirection: 'row',
    borderRadius: r.xl,
    backgroundColor: colors.surface,
    borderWidth: scheme === 'dark' ? StyleSheet.hairlineWidth : 0,
    borderColor: colors.border,
    ...(scheme === 'light' ? shadows.sm : {}),
  },
  stat: {
    alignItems: 'center',
    gap: 2,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xs,
  },
  statSep: { borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: colors.border },
  dim: { backgroundColor: colors.overlay },
  dialog: {
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: r.xl,
    backgroundColor: colors.elevated,
    ...shadows.lg,
  },
}));
