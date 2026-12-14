import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Stack, router, type Href } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, Linking, Pressable, StyleSheet, View } from 'react-native';

import { deleteMyAnalytics, exportData } from '@/features/account/api';
import { useUserId } from '@/features/auth/session';
import { fetchPrivacySettings, friendKeys, updatePrivacySettings } from '@/features/friends/api';
import type { PrivacySettings } from '@/features/friends/model';
import { toUserMessage } from '@/lib/errors';
import { useFlag } from '@/lib/flags';

import {
  ErrorText,
  GlyphIcon,
  Icon,
  type IconName,
  Screen,
  SwitchRow,
  Text,
} from '@/ui/components';
import { Tile } from '@/ui/depth';
import { haptics } from '@/ui/haptics';
import { HeaderArt, IdentityHeader, useIdentityHeaderOptions } from '@/ui/IdentityHeader';
import { radius, spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

// Every line below is checked against the code: RLS policies (migration 20261209000000),
// the daily purge (20261207040000), the delete-account function and notify-rules.ts.

const PILLARS: { icon: IconName; value: string; label: string }[] = [
  { icon: 'people-circle-outline', value: 'Círculos', label: 'Quién te ve' },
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
    title: 'Sin terceros',
    text: 'Ni anuncios, ni venta, ni SDK ajenos.',
  },
  {
    icon: 'cloud-offline-outline',
    title: 'Borrado completo',
    text: 'Tu cuenta se va con todos tus datos.',
  },
];

export default function Privacy() {
  const t = useTheme();
  // Ads stay off until the ads_enabled flag (docs/MONETIZACION.md); then this screen says so.
  const ads = useFlag('ads_enabled');
  const pillars = ads.enabled
    ? PILLARS.map((p) => (p.label === 'Anuncios' ? { ...p, value: 'Con permiso' } : p))
    : PILLARS;
  const headerOptions = useIdentityHeaderOptions();
  const [exporting, setExporting] = useState(false);
  const [exported, setExported] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  async function onExport() {
    if (exporting) return;
    setExporting(true);
    setExportError(null);
    try {
      const { url } = await exportData();
      await Linking.openURL(url);
      haptics.success();
      setExported(true);
    } catch (e) {
      haptics.warning();
      setExportError(toUserMessage(e));
    } finally {
      setExporting(false);
    }
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: '', ...headerOptions }} />
      <IdentityHeader
        art={<HeaderArt name="headerPrivacy" />}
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

      <Tile style={[styles.card, styles.pillars]}>
        {pillars.map((p, i) => (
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
            <GlyphIcon
              name={p.icon}
              size={18}
              color={t.colors.primary}
              bg={t.colors.primarySoft}
              style={styles.pillarIcon}
            />
            <Text variant="bodyStrong" numberOfLines={1}>
              {p.value}
            </Text>
            <Text variant="caption" tone="muted" numberOfLines={1}>
              {p.label}
            </Text>
          </View>
        ))}
      </Tile>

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
              <GlyphIcon
                name={d.icon}
                size={18}
                color={t.colors.primary}
                bg={t.colors.surfaceAlt}
                style={styles.rowIcon}
              />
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
                <Icon name={a.icon} size={11} color={mine ? t.colors.ok : t.colors.primary} plain />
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
            <GlyphIcon
              name={p.icon}
              size={18}
              color={t.colors.ok}
              bg={t.colors.okSoft}
              style={styles.rowIcon}
            />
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

      <UsageData />

      <Group title="Tú decides">
        <Action
          first
          icon="hourglass-outline"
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
        {ads.enabled ? (
          <Action
            icon="megaphone-outline"
            title="Anuncios"
            text="Elige si ves anuncios y de qué tipo."
            href="/settings/ads"
          />
        ) : null}
        <Action
          icon="download-outline"
          title="Descargar mis datos"
          text={exported ? 'Listo. El enlace dura 1 hora.' : 'Una copia de todo, en JSON.'}
          busy={exporting}
          onPress={() => void onExport()}
        />
        <Action
          danger
          icon="trash-outline"
          title="Eliminar cuenta"
          text="En Ajustes, al final."
          onPress={() => router.dismissTo('/settings')}
        />
      </Group>
      <ErrorText>{exportError}</ErrorText>

      <Pressable
        accessibilityRole="link"
        onPress={() => {
          haptics.tap();
          router.push({ pathname: '/legal/[doc]', params: { doc: 'privacidad' } });
        }}
        style={({ pressed }) => [styles.footer, pressed && styles.pressed]}
      >
        <Text variant="caption" tone="muted" align="center">
          Esto es un resumen.{' '}
          <Text variant="caption" tone="primary">
            Ver la política completa
          </Text>
          .
        </Text>
      </Pressable>
    </Screen>
  );
}

/** Statistics and error reports: both switchable, with a way to erase what was sent. */
function UsageData() {
  const userId = useUserId();
  const queryClient = useQueryClient();
  const settings = useQuery({ queryKey: friendKeys.privacy, queryFn: fetchPrivacySettings });
  const [error, setError] = useState<string | null>(null);
  const [erased, setErased] = useState(false);

  const save = useMutation({
    mutationFn: (changes: Partial<PrivacySettings>) => updatePrivacySettings(userId, changes),
    onMutate: (changes) => {
      const previous = queryClient.getQueryData<PrivacySettings>(friendKeys.privacy);
      if (previous) queryClient.setQueryData(friendKeys.privacy, { ...previous, ...changes });
      setError(null);
      return previous;
    },
    onError: (e, _changes, previous) => {
      if (previous) queryClient.setQueryData(friendKeys.privacy, previous);
      setError(toUserMessage(e));
    },
  });
  const erase = useMutation({
    mutationFn: deleteMyAnalytics,
    onSuccess: () => {
      haptics.success();
      setErased(true);
    },
    onError: (e) => setError(toUserMessage(e)),
  });

  const s = settings.data;
  return (
    <>
      <Group title="Datos de uso">
        <SwitchRow
          icon="stats-chart-outline"
          title="Estadísticas de uso"
          subtitle="Qué funciones se usan. Sin mensajes."
          value={s?.analytics_enabled ?? false}
          disabled={!s}
          onValueChange={(v) => save.mutate({ analytics_enabled: v })}
        />
        <SwitchRow
          icon="bug-outline"
          title="Informes de errores"
          subtitle="Nos avisan cuando algo falla."
          value={s?.crash_reports_enabled ?? false}
          disabled={!s}
          onValueChange={(v) => save.mutate({ crash_reports_enabled: v })}
        />
        <Action
          icon="funnel-outline"
          title="Borrar mis datos de uso"
          text={erased ? 'Listo. Se borraron.' : 'Estadísticas y errores enviados.'}
          busy={erase.isPending}
          onPress={() =>
            Alert.alert('¿Borrar tus datos de uso?', 'No afecta a tu cuenta ni a tus chats.', [
              { text: 'Cancelar', style: 'cancel' },
              { text: 'Borrar', style: 'destructive', onPress: () => erase.mutate() },
            ])
          }
        />
      </Group>
      <ErrorText>{error}</ErrorText>
    </>
  );
}

function divider(color: string) {
  return { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color };
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.group}>
      <Text variant="overline" tone="subtle" accessibilityRole="header" style={styles.groupTitle}>
        {title}
      </Text>
      <Tile flat style={[styles.card]}>
        {children}
      </Tile>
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
  busy,
}: {
  icon: IconName;
  title: string;
  text: string;
  href?: Href;
  onPress?: () => void;
  first?: boolean;
  danger?: boolean;
  /** Shows a spinner in place of the chevron and ignores taps. */
  busy?: boolean;
}) {
  const t = useTheme();
  const color = danger ? t.colors.danger : t.colors.primary;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${text}`}
      accessibilityState={{ busy: !!busy }}
      disabled={busy}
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
      <GlyphIcon
        name={icon}
        size={18}
        color={color}
        bg={danger ? t.colors.dangerSoft : t.colors.primarySoft}
        style={styles.rowIcon}
      />
      <View style={styles.flex}>
        <Text variant="bodyStrong" numberOfLines={1} color={danger ? t.colors.danger : undefined}>
          {title}
        </Text>
        <Text variant="caption" tone="muted" numberOfLines={1}>
          {text}
        </Text>
      </View>
      {busy ? (
        <ActivityIndicator color={color} />
      ) : (
        <Icon name="chevron-forward" size={16} color={t.colors.subtle} />
      )}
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
