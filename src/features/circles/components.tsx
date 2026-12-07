import * as Clipboard from 'expo-clipboard';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import type { CircleMember } from '@/lib/types';
import { Avatar, Button, Icon, IconButton, Skeleton, Text } from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { fontFamily, radius, spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

import { formatInviteCode } from './invite-code';
import { joinedLabel, peopleLabel } from './presentation';

/** Circle identity: brand-filled icon, name, what a circle shares and the member count. */
export function CircleSummary({ name, count }: { name: string; count: number }) {
  const t = useTheme();
  return (
    <View style={styles.summary}>
      <View style={[styles.halo, { backgroundColor: t.colors.primarySoft }]}>
        <View style={[styles.circleIcon, { backgroundColor: t.colors.primary }]}>
          <Icon name="people" size={34} color={t.colors.onPrimary} />
        </View>
      </View>
      <Text variant="title" align="center" numberOfLines={2} accessibilityRole="header">
        {name}
      </Text>
      <Text tone="muted" align="center">
        Compartiendo ubicación y chats
      </Text>
      <View style={[styles.countPill, { backgroundColor: t.colors.primarySoft }]}>
        <Icon name="people-outline" size={16} color={t.colors.primary} />
        <Text variant="label" tone="primary">
          {peopleLabel(count)}
        </Text>
      </View>
    </View>
  );
}

export function CircleSummarySkeleton() {
  return (
    <View style={styles.summary}>
      <Skeleton width={88} height={88} rounded={44} />
      <Skeleton width={160} height={26} />
      <Skeleton width={200} height={14} />
    </View>
  );
}

/**
 * Admins' invite card. With a live code (read from the database) it shows the code, its
 * real expiry, copy and share; otherwise it explains the rules and creates one.
 */
export function InviteCard({
  code,
  expiry,
  creating,
  onCreate,
  onShare,
}: {
  code: string | null;
  expiry: string | null;
  creating: boolean;
  onCreate: () => void;
  onShare: () => void;
}) {
  const t = useTheme();
  const [copied, setCopied] = useState(false);
  const card = [
    styles.card,
    { backgroundColor: t.colors.surface, borderColor: t.colors.border },
    t.scheme === 'light' && t.shadows.sm,
  ];

  if (code && expiry) {
    const pretty = formatInviteCode(code);
    return (
      <View style={card}>
        <View style={styles.codeRow}>
          <View style={[styles.keyIcon, { backgroundColor: t.colors.primarySoft }]}>
            <Icon name="key-outline" size={24} color={t.colors.primary} />
          </View>
          <View style={styles.flex}>
            <Text variant="caption" tone="muted">
              Código de invitación
            </Text>
            <View style={styles.codeLine}>
              <Text
                variant="display"
                style={styles.code}
                numberOfLines={1}
                accessibilityRole="text"
              >
                {pretty}
              </Text>
              <IconButton
                icon={copied ? 'checkmark' : 'copy-outline'}
                label={copied ? 'Código copiado' : 'Copiar código'}
                size={40}
                onPress={async () => {
                  await Clipboard.setStringAsync(pretty);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1800);
                }}
              />
            </View>
          </View>
        </View>
        <View style={styles.rules}>
          <Rule icon="time-outline" text={`${expiry} · sirve una sola vez`} />
          <Rule icon="person-add-outline" text="Quien lo use entra al círculo y a su chat." />
        </View>
        <Button label="Compartir código" icon="share-outline" onPress={onShare} />
        <Button
          label="Crear otro código"
          icon="refresh"
          variant="ghost"
          size="md"
          loading={creating}
          onPress={onCreate}
        />
      </View>
    );
  }

  return (
    <View style={card}>
      <View style={styles.codeRow}>
        <View style={[styles.keyIcon, { backgroundColor: t.colors.primarySoft }]}>
          <Icon name="person-add-outline" size={24} color={t.colors.primary} />
        </View>
        <View style={styles.flex}>
          <Text variant="heading">Invita a alguien</Text>
          <Text variant="caption" tone="muted">
            Comparte un código para que otra persona se una a este círculo y vea su mapa y su chat.
          </Text>
        </View>
      </View>
      <View style={styles.rules}>
        <Rule icon="time-outline" text="El código caduca en 48 horas y sirve una sola vez." />
      </View>
      <Button
        label="Crear código de invitación"
        icon="key-outline"
        loading={creating}
        onPress={onCreate}
      />
    </View>
  );
}

function Rule({ icon, text }: { icon: 'time-outline' | 'person-add-outline'; text: string }) {
  const t = useTheme();
  return (
    <View style={styles.rule}>
      <Icon name={icon} size={16} color={t.colors.muted} />
      <Text variant="caption" tone="muted" style={styles.flex}>
        {text}
      </Text>
    </View>
  );
}

/** One member: photo, name with a discreet "Tú", the real role as a chip, join date. */
export function MemberRow({
  member,
  isMe,
  onRemove,
}: {
  member: CircleMember;
  isMe: boolean;
  onRemove?: () => void;
}) {
  const t = useTheme();
  const name = member.profile?.display_name ?? 'Persona';
  const admin = member.role === 'admin';
  const joined = joinedLabel(member.joined_at);
  return (
    <View
      style={styles.member}
      accessible={!onRemove}
      accessibilityLabel={[name, isMe ? 'tú' : null, admin ? 'Administrador' : 'Miembro', joined]
        .filter(Boolean)
        .join('. ')}
    >
      <Avatar
        name={name}
        url={member.profile?.avatar_url ?? null}
        emoji={member.profile?.avatar_emoji}
        color={member.profile?.color ?? t.colors.primary}
        size={52}
      />
      <View style={styles.flex}>
        <View style={styles.nameLine}>
          <Text variant="bodyStrong" numberOfLines={1} style={styles.shrink}>
            {name}
          </Text>
          {isMe ? (
            <Text variant="caption" tone="subtle">
              · Tú
            </Text>
          ) : null}
        </View>
        <Text variant="caption" tone="muted" numberOfLines={1}>
          {joined}
        </Text>
      </View>
      <View
        style={[
          styles.role,
          { backgroundColor: admin ? t.colors.primarySoft : t.colors.surfaceAlt },
        ]}
      >
        <Text
          variant="caption"
          color={admin ? t.colors.primary : t.colors.muted}
          style={styles.roleText}
          maxFontSizeMultiplier={1.3}
        >
          {admin ? 'Administrador' : 'Miembro'}
        </Text>
      </View>
      {onRemove ? (
        <IconButton
          icon="person-remove-outline"
          label={`Quitar a ${name} del círculo`}
          tone="danger"
          size={44}
          onPress={onRemove}
        />
      ) : null}
    </View>
  );
}

/** Text link on the right of a section title (for example "Administrar"). */
export function SectionLink({
  label,
  icon,
  onPress,
  a11yLabel,
}: {
  label: string;
  icon: 'chevron-forward' | 'checkmark';
  onPress: () => void;
  a11yLabel: string;
}) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={a11yLabel}
      hitSlop={8}
      onPress={() => {
        haptics.tap();
        onPress();
      }}
      style={({ pressed }) => [styles.link, pressed && { opacity: 0.7 }]}
    >
      <Text variant="label" tone="primary">
        {label}
      </Text>
      <Icon name={icon} size={18} color={t.colors.primary} />
    </Pressable>
  );
}

/** Factual privacy note: who can see this circle's locations and chat. */
export function PrivacyNote() {
  const t = useTheme();
  return (
    <View
      style={[styles.note, { backgroundColor: t.colors.primarySoft, borderColor: t.colors.border }]}
      accessible
    >
      <Icon name="shield-checkmark" size={30} color={t.colors.primary} />
      <View style={styles.flex}>
        <Text variant="bodyStrong">Tu privacidad es importante</Text>
        <Text variant="caption" tone="muted">
          Solo los miembros de este círculo ven tu ubicación y su chat, y nadie la ve mientras estás
          en pausa.
        </Text>
      </View>
    </View>
  );
}

/** A short numbered "what happens next" list, with a line joining the steps. */
export function StepsCard({ title, steps }: { title: string; steps: string[] }) {
  const t = useTheme();
  return (
    <View
      style={[styles.steps, { backgroundColor: t.colors.surface, borderColor: t.colors.border }]}
    >
      <Text variant="overline" tone="primary">
        {title}
      </Text>
      {steps.map((step, i) => (
        <View key={step} style={styles.step}>
          <View style={styles.stepRail}>
            <View style={[styles.stepNum, { backgroundColor: t.colors.primarySoft }]}>
              <Text variant="label" tone="primary">
                {i + 1}
              </Text>
            </View>
            {i < steps.length - 1 ? (
              <View style={[styles.stepLine, { backgroundColor: t.colors.border }]} />
            ) : null}
          </View>
          <Text style={[styles.flex, styles.stepText]}>{step}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  steps: {
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
  step: { flexDirection: 'row', gap: spacing.sm + 4 },
  stepRail: { alignItems: 'center' },
  stepNum: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepLine: { width: 2, flex: 1, minHeight: 10, marginTop: 4 },
  stepText: { paddingTop: 3, paddingBottom: spacing.sm },
  shrink: { flexShrink: 1 },
  summary: { alignItems: 'center', gap: spacing.xs + 2, paddingTop: spacing.xs },
  halo: {
    width: 104,
    height: 104,
    borderRadius: 52,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  circleIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 32,
    paddingHorizontal: spacing.md - 2,
    borderRadius: radius.pill,
    marginTop: spacing.xs,
  },
  card: {
    borderRadius: radius.xl,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.md + 2,
    gap: spacing.md - 2,
  },
  codeRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  keyIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  codeLine: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  code: { letterSpacing: 2, flexShrink: 1 },
  rules: { gap: spacing.xs + 2 },
  rule: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  member: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 4,
    minHeight: 76,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
  },
  nameLine: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  role: { paddingHorizontal: spacing.sm + 2, paddingVertical: 4, borderRadius: radius.pill },
  roleText: { fontFamily: fontFamily.semibold },
  link: { flexDirection: 'row', alignItems: 'center', gap: 2, minHeight: 44 },
  note: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md + 2,
    borderRadius: radius.xl,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
