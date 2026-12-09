import { onlineManager, useQuery } from '@tanstack/react-query';
import { Stack, router, type Href } from 'expo-router';
import { useMemo, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { Faq, ListCard } from '@/features/about/AboutParts';
import { useUserId } from '@/features/auth/session';
import { buildFaqs, HELP_TOPICS, searchFaqs, type HelpTopic } from '@/features/help/faqs';
import { fetchProfile } from '@/features/profile/api';
import { permissionSummary, saverDescription } from '@/features/settings/presentation';
import { queryKeys } from '@/lib/query';
import { pauseLabel } from '@/location/pause';
import { currentPlatform } from '@/permissions/system';
import { usePermissions } from '@/permissions/use-permissions';
import { Button, Divider, Icon, Screen, Text, type IconName } from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { HeaderArt, IdentityHeader, useIdentityHeaderOptions } from '@/ui/IdentityHeader';
import { FilterChips, SearchField } from '@/ui/SearchField';
import { radius, spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

const ALL = 'all';

export default function Help() {
  const t = useTheme();
  const headerOptions = useIdentityHeaderOptions();
  const [query, setQuery] = useState('');
  const [topic, setTopic] = useState<HelpTopic | typeof ALL>(ALL);
  const faqs = useMemo(() => buildFaqs(saverDescription()), []);
  const shown = searchFaqs(faqs, query, topic === ALL ? null : topic, Platform.OS);
  const browsing = !query.trim() && topic === ALL;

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
            Ayuda
          </Text>
          <Text tone="muted">Respuestas al instante.</Text>
        </View>
      </IdentityHeader>

      <HealthCard />

      <SearchField
        value={query}
        onChange={setQuery}
        placeholder="Busca tu duda"
        label="Buscar en la ayuda"
      />
      <FilterChips
        label="Temas"
        value={topic}
        onChange={setTopic}
        options={[
          { value: ALL, label: 'Todo' },
          ...HELP_TOPICS.map((x) => ({ value: x.id, label: x.label })),
        ]}
      />

      {shown.length === 0 ? (
        <View
          style={[
            styles.empty,
            { backgroundColor: t.colors.surface, borderColor: t.colors.border },
          ]}
        >
          <Icon name="search-outline" size={24} color={t.colors.subtle} />
          <Text variant="bodyStrong" align="center">
            Sin resultados
          </Text>
          <Text tone="muted" align="center">
            Prueba otras palabras o cuéntanos tu caso.
          </Text>
        </View>
      ) : browsing ? (
        HELP_TOPICS.map((x) => {
          const items = shown.filter((f) => f.topic === x.id);
          if (!items.length) return null;
          return (
            <View key={x.id} style={styles.group}>
              <View style={styles.groupHead}>
                <View style={[styles.groupIcon, { backgroundColor: t.colors.primarySoft }]}>
                  <Icon name={x.icon as IconName} size={15} color={t.colors.primary} />
                </View>
                <Text variant="overline" tone="subtle">
                  {x.label}
                </Text>
              </View>
              <FaqList items={items} />
            </View>
          );
        })
      ) : (
        <View style={styles.group}>
          <Text variant="overline" tone="subtle" style={styles.pad}>
            {shown.length === 1 ? '1 respuesta' : `${shown.length} respuestas`}
          </Text>
          <FaqList items={shown} />
        </View>
      )}

      <View
        style={[
          styles.contact,
          { backgroundColor: t.colors.surface, borderColor: t.colors.border },
        ]}
      >
        <View style={[styles.contactIcon, { backgroundColor: t.colors.primarySoft }]}>
          <Icon name="chatbubble-ellipses" size={22} color={t.colors.primary} />
        </View>
        <Text variant="subheading" align="center">
          ¿Sigues con dudas?
        </Text>
        <Text tone="muted" align="center">
          Cuéntanos y lo revisamos.
        </Text>
        <View style={styles.contactActions}>
          <Button
            label="Informar un problema"
            icon="create-outline"
            pill
            onPress={() => router.push('/settings/report')}
          />
          <Button
            label="Ver diagnóstico"
            icon="pulse-outline"
            variant="ghost"
            onPress={() => router.push('/settings/diagnostics')}
          />
        </View>
      </View>
    </Screen>
  );
}

function FaqList({ items }: { items: ReturnType<typeof buildFaqs> }) {
  return (
    <ListCard>
      {items.map((f, i) => (
        <View key={f.q}>
          {i > 0 ? <Divider inset={16} /> : null}
          <Faq
            q={f.q}
            a={f.a}
            action={
              f.action
                ? { label: f.action.label, onPress: () => router.push(f.action!.href as Href) }
                : undefined
            }
          />
        </View>
      ))}
    </ListCard>
  );
}

type Check = { icon: IconName; label: string; value: string; ok: boolean; href: Href };

/** A quick self-check of what usually breaks: permissions, pause and connection. */
function HealthCard() {
  const t = useTheme();
  const userId = useUserId();
  const permissions = usePermissions();
  const profile = useQuery({
    queryKey: queryKeys.profile(userId),
    queryFn: () => fetchProfile(userId),
  });
  const perms = permissionSummary(currentPlatform, permissions.data);
  const pause = pauseLabel(profile.data?.sharing_paused_until);
  const online = onlineManager.isOnline();
  const checks: Check[] = [
    {
      icon: 'shield-checkmark-outline',
      label: 'Permisos',
      value: perms.tone === 'ok' ? 'Completos' : perms.label,
      ok: perms.tone !== 'warn',
      href: '/settings/permissions',
    },
    {
      icon: 'location-outline',
      label: 'Ubicación',
      value: pause ? 'En pausa' : 'Activa',
      ok: !pause,
      href: '/pause',
    },
    {
      icon: online ? 'wifi' : 'cloud-offline-outline',
      label: 'Conexión',
      value: online ? 'En línea' : 'Sin conexión',
      ok: online,
      href: '/settings/diagnostics',
    },
  ];
  const issues = checks.filter((c) => !c.ok).length;
  const tone = issues ? t.colors.warn : t.colors.ok;
  const soft = issues ? t.colors.warnSoft : t.colors.okSoft;

  return (
    <View
      style={[styles.health, { backgroundColor: t.colors.surface, borderColor: t.colors.border }]}
    >
      <View style={styles.healthHead}>
        <View style={[styles.healthBadge, { backgroundColor: soft }]}>
          <Icon name={issues ? 'alert-circle' : 'checkmark-circle'} size={22} color={tone} />
        </View>
        <View style={styles.flex}>
          <Text variant="bodyStrong">
            {issues === 0
              ? 'Todo funciona bien'
              : issues === 1
                ? 'Revisa 1 cosa'
                : `Revisa ${issues} cosas`}
          </Text>
          <Text variant="caption" tone="muted">
            Revisión rápida de tu teléfono.
          </Text>
        </View>
      </View>
      <View style={[styles.checks, { borderColor: t.colors.divider }]}>
        {checks.map((c) => (
          <Pressable
            key={c.label}
            accessibilityRole="button"
            accessibilityLabel={`${c.label}: ${c.value}`}
            onPress={() => {
              haptics.tap();
              router.push(c.href);
            }}
            style={({ pressed }) => [styles.check, pressed && styles.pressed]}
          >
            <Icon name={c.icon} size={18} color={c.ok ? t.colors.muted : t.colors.warn} />
            <Text variant="caption" tone="subtle">
              {c.label}
            </Text>
            <Text
              variant="label"
              numberOfLines={1}
              color={c.ok ? t.colors.text : t.colors.warn}
              align="center"
            >
              {c.value}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  pressed: { opacity: 0.7 },
  header: { marginTop: -spacing.lg },
  heroText: { gap: spacing.xs, maxWidth: '58%' },
  pad: { paddingHorizontal: spacing.xs },
  health: {
    padding: spacing.md,
    gap: spacing.md,
    borderRadius: radius.xl,
    borderWidth: StyleSheet.hairlineWidth,
  },
  healthHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  healthBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checks: {
    flexDirection: 'row',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: spacing.md,
  },
  check: { flex: 1, alignItems: 'center', gap: 3, paddingHorizontal: 2 },
  group: { gap: spacing.sm },
  groupHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs + 2 },
  groupIcon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  empty: {
    alignItems: 'center',
    gap: spacing.xs,
    padding: spacing.lg,
    borderRadius: radius.xl,
    borderWidth: StyleSheet.hairlineWidth,
  },
  contact: {
    alignItems: 'center',
    gap: spacing.xs,
    padding: spacing.lg,
    borderRadius: radius.xl,
    borderWidth: StyleSheet.hairlineWidth,
    marginTop: spacing.sm,
  },
  contactIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  contactActions: { alignSelf: 'stretch', gap: spacing.xs, marginTop: spacing.sm },
});
