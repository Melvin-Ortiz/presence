import { Stack, router, type Href } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon, Screen, Text, type IconName } from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { HeaderArt, IdentityHeader, useIdentityHeaderOptions } from '@/ui/IdentityHeader';
import { radius, spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

// Every line below is checked against the code: RLS policies (migration 20261209000000),
// the daily purge (20261207040000), the delete-account function and notify-rules.ts.

const PILLARS: { icon: IconName; value: string; label: string }[] = [
  { icon: 'people-outline', value: 'Círculos', label: 'Quién te ve' },
  { icon: 'time-outline', value: '7 días', label: 'Historial' },
  { icon: 'ban-outline', value: 'Cero', label: 'Anuncios' },
];

type Audience = 'circles' | 'you' | 'chat';

const AUDIENCE: Record<Audience, { label: string; icon: IconName }> = {
  circles: { label: 'Círculos', icon: 'people' },
  you: { label: 'Solo tú', icon: 'lock-closed' },
  chat: { label: 'El chat', icon: 'chatbubbles' },
};

const DATA: { icon: IconName; title: string; text: string; audience: Audience }[] = [
  {
    icon: 'location-outline',
    title: 'Ubicación',
    text: 'Tu punto en el mapa.',
    audience: 'circles',
  },
  {
    icon: 'footsteps-outline',
    title: 'Historial',
    text: 'Se borra a los 7 días.',
    audience: 'you',
  },
  {
    icon: 'battery-half-outline',
    title: 'Batería',
    text: 'Y si te mueves.',
    audience: 'circles',
  },
  {
    icon: 'person-circle-outline',
    title: 'Perfil',
    text: 'Nombre, foto, estado.',
    audience: 'circles',
  },
  {
    icon: 'chatbubbles-outline',
    title: 'Chats',
    text: 'Mensajes, fotos y voz.',
    audience: 'chat',
  },
];

const PROMISES: { icon: IconName; title: string; text: string }[] = [
  {
    icon: 'pause-circle-outline',
    title: 'En pausa, nadie te ve',
    text: 'Tu ubicación se oculta al instante.',
  },
  {
    icon: 'notifications-off-outline',
    title: 'Avisos sin texto',
    text: 'Dicen quién te escribió, no qué.',
  },
  {
    icon: 'eye-off-outline',
    title: 'Sin rastreo',
    text: 'Ni anuncios, ni analítica, ni venta.',
  },
  {
    icon: 'trash-outline',
    title: 'Borrado completo',
    text: 'Tu cuenta se va con todos tus datos.',
  },
];

export default function Privacy() {
  const t = useTheme();
  const headerOptions = useIdentityHeaderOptions();

  return (
    <Screen>
      <Stack.Screen options={{ title: '', ...headerOptions }} />
      <IdentityHeader
        art={<HeaderArt name="headerSettings" />}
        bleed={spacing.lg}
        style={styles.header}
      >
        <View style={styles.heroText}>
          <Text variant="title" accessibilityRole="header">
            Privacidad
          </Text>
          <Text tone="muted">Tú tienes el control.</Text>
        </View>
      </IdentityHeader>

      <View
        style={[
          styles.card,
          styles.pillars,
          { backgroundColor: t.colors.surface, borderColor: t.colors.border },
        ]}
      >
        {PILLARS.map((p, i) => (
          <View
            key={p.label}
            accessible
            accessibilityLabel={`${p.label}: ${p.value}`}
            style={[
              styles.pillar,
              i > 0 && {
                borderLeftWidth: StyleSheet.hairlineWidth,
                borderLeftColor: t.colors.border,
              },
            ]}
          >
            <View style={[styles.pillarIcon, { backgroundColor: t.colors.primarySoft }]}>
              <Icon name={p.icon} size={18} color={t.colors.primary} />
            </View>
            <Text variant="bodyStrong" numberOfLines={1}>
              {p.value}
            </Text>
            <Text variant="caption" tone="muted" numberOfLines={1}>
              {p.label}
            </Text>
          </View>
        ))}
      </View>

      <Group title="Qué usa y quién lo ve">
        {DATA.map((d, i) => {
          const a = AUDIENCE[d.audience];
          const mine = d.audience === 'you';
          return (
            <View
              key={d.title}
              accessible
              accessibilityLabel={`${d.title}. ${d.text} Lo ven: ${a.label}.`}
              style={[styles.row, i > 0 && divider(t.colors.border)]}
            >
              <View style={[styles.rowIcon, { backgroundColor: t.colors.surfaceAlt }]}>
                <Icon name={d.icon} size={18} color={t.colors.text} />
              </View>
              <View style={styles.flex}>
                <Text variant="bodyStrong" numberOfLines={1}>
                  {d.title}
                </Text>
                <Text variant="caption" tone="muted" numberOfLines={1}>
                  {d.text}
                </Text>
              </View>
              <View
                style={[
                  styles.pill,
                  { backgroundColor: mine ? t.colors.okSoft : t.colors.primarySoft },
                ]}
              >
                <Icon name={a.icon} size={11} color={mine ? t.colors.ok : t.colors.primary} />
                <Text variant="caption" color={mine ? t.colors.ok : t.colors.primary}>
                  {a.label}
                </Text>
              </View>
            </View>
          );
        })}
      </Group>

      <Group title="Lo que prometemos">
        {PROMISES.map((p, i) => (
          <View key={p.title} accessible style={[styles.row, i > 0 && divider(t.colors.border)]}>
            <View style={[styles.rowIcon, { backgroundColor: t.colors.okSoft }]}>
              <Icon name={p.icon} size={18} color={t.colors.ok} />
            </View>
            <View style={styles.flex}>
              <Text variant="bodyStrong" numberOfLines={1}>
                {p.title}
              </Text>
              <Text variant="caption" tone="muted" numberOfLines={1}>
                {p.text}
              </Text>
            </View>
          </View>
        ))}
      </Group>

      <Group title="Tú decides">
        <Action
          first
          icon="pause-circle-outline"
          title="Pausar ubicación"
          text="Por un rato o sin límite."
          href="/pause"
        />
        <Action
          icon="shield-checkmark-outline"
          title="Revisar permisos"
          text="Mira qué puede usar Presence."
          href="/settings/permissions"
        />
        <Action
          danger
          icon="trash-outline"
          title="Eliminar cuenta"
          text="En Ajustes, al final."
          onPress={() => router.dismissTo('/settings')}
        />
      </Group>

      <Pressable
        accessibilityRole="link"
        onPress={() => {
          haptics.tap();
          router.push('/settings/terms');
        }}
        style={({ pressed }) => [styles.footer, pressed && styles.pressed]}
      >
        <Text variant="caption" tone="muted" align="center">
          Sin letra pequeña. Lee también los{' '}
          <Text variant="caption" tone="primary">
            Términos de uso
          </Text>
          .
        </Text>
      </Pressable>
    </Screen>
  );
}

function divider(color: string) {
  return { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color };
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  const t = useTheme();
  return (
    <View style={styles.group}>
      <Text variant="overline" tone="subtle" accessibilityRole="header" style={styles.groupTitle}>
        {title}
      </Text>
      <View
        style={[styles.card, { backgroundColor: t.colors.surface, borderColor: t.colors.border }]}
      >
        {children}
      </View>
    </View>
  );
}

function Action({
  icon,
  title,
  text,
  href,
  onPress,
  first,
  danger,
}: {
  icon: IconName;
  title: string;
  text: string;
  href?: Href;
  onPress?: () => void;
  first?: boolean;
  danger?: boolean;
}) {
  const t = useTheme();
  const color = danger ? t.colors.danger : t.colors.primary;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${text}`}
      onPress={() => {
        haptics.tap();
        if (onPress) onPress();
        else if (href) router.push(href);
      }}
      style={({ pressed }) => [
        styles.row,
        !first && divider(t.colors.border),
        pressed && { backgroundColor: t.colors.surfaceAlt },
      ]}
    >
      <View
        style={[
          styles.rowIcon,
          { backgroundColor: danger ? t.colors.dangerSoft : t.colors.primarySoft },
        ]}
      >
        <Icon name={icon} size={18} color={color} />
      </View>
      <View style={styles.flex}>
        <Text variant="bodyStrong" numberOfLines={1} color={danger ? t.colors.danger : undefined}>
          {title}
        </Text>
        <Text variant="caption" tone="muted" numberOfLines={1}>
          {text}
        </Text>
      </View>
      <Icon name="chevron-forward" size={16} color={t.colors.subtle} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 2 },
  header: { marginTop: -spacing.lg },
  heroText: { gap: spacing.xs, maxWidth: '58%' },
  card: {
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  pillars: { flexDirection: 'row', marginTop: -spacing.md },
  pillar: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xs,
  },
  pillarIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  group: { gap: spacing.sm },
  groupTitle: { paddingHorizontal: spacing.xs },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 4,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
  },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  footer: { paddingVertical: spacing.sm, paddingHorizontal: spacing.lg },
  pressed: { opacity: 0.6 },
});
