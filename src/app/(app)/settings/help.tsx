import { onlineManager, useQuery } from '@tanstack/react-query';
import { Stack, router, type Href } from 'expo-router';
import { useMemo, useState } from 'react';
import { Linking, Platform, Pressable, StyleSheet, View } from 'react-native';

import { Faq, ListCard } from '@/features/about/AboutParts';
import { useUserId } from '@/features/auth/session';
import { buildFaqs, HELP_TOPICS, HELP_URL, searchFaqs, type HelpTopic } from '@/features/help/faqs';
import { fetchProfile } from '@/features/profile/api';
import { permissionSummary, saverDescription } from '@/features/settings/presentation';
import { queryKeys } from '@/lib/query';
import { STATUS_PAGE_URL } from '@/lib/service-health';
import { pauseLabel } from '@/location/pause';
import { currentPlatform } from '@/permissions/system';
import { usePermissions } from '@/permissions/use-permissions';
import { Button, Divider, GlyphIcon, Icon, type IconName, Screen, Text } from '@/ui/components';
import { Gem, Tile } from '@/ui/depth';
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
        art={<HeaderArt name="headerHelp" />}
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
        <Tile flat style={[styles.empty]}>
          <Icon name="search-outline" size={24} color={t.colors.subtle} />
          <Text variant="bodyStrong" align="center">
            Sin resultados
          </Text>
          <Text tone="muted" align="center">
            Prueba otras palabras o cuéntanos tu caso.
          </Text>
        </Tile>
      ) : browsing ? (
        HELP_TOPICS.map((x) => {
          const items = shown.filter((f) => f.topic === x.id);
          if (!items.length) return null;
          return (
            <View key={x.id} style={styles.group}>
              <View style={styles.groupHead}>
                <GlyphIcon
                  name={x.icon as IconName}
                  size={15}
                  color={t.colors.primary}
                  bg={t.colors.primarySoft}
                  style={styles.groupIcon}
                />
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

      <Tile flat style={[styles.contact]}>
        <GlyphIcon
          name="chatbubble-ellipses"
          size={22}
          color={t.colors.primary}
          bg={t.colors.primarySoft}
          style={styles.contactIcon}
        />
        <Text variant="subheading" align="center">
          ¿Sigues con dudas?
        </Text>
        <Text tone="muted" align="center">
          Te respondemos en 48 h o menos.
        </Text>
        <View style={styles.contactActions}>
          <Button
            label="Escribir a soporte"
            icon="create-outline"
            pill
            onPress={() => router.push('/settings/report')}
          />
          <Button
            label="Mis consultas"
            icon="file-tray-outline"
            variant="secondary"
            onPress={() => router.push('/settings/support')}
          />
          <Button
            label="Estado del servicio"
            icon="pulse-outline"
            variant="ghost"
            onPress={() => void Linking.openURL(STATUS_PAGE_URL)}
          />
          <Button
            label="Ayuda en la web"
            icon="globe-outline"
            variant="ghost"
            onPress={() => void Linking.openURL(HELP_URL)}
          />
        </View>
      </Tile>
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
            steps={f.steps}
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
      icon: 'checkmark-circle-outline',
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

  return (
    <Tile style={[styles.health]}>
      <View style={styles.healthHead}>
        <Gem color={tone} size={40} round>
          <Icon name={issues ? 'alert' : 'checkmark'} size={20} color="#FFFFFF" />
        </Gem>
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
    </Tile>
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
