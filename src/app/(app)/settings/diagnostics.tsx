import * as Clipboard from 'expo-clipboard';
import { Stack, router, type Href } from 'expo-router';
import { useState } from 'react';
import { AccessibilityInfo, Pressable, Share, StyleSheet, View } from 'react-native';

import { collectDiagnostics } from '@/features/about/collect';
import {
  buildReport,
  diagnosticHealth,
  permissionStateText,
  type HealthArea,
} from '@/features/about/diagnostics';
import { useOnline } from '@/lib/network';
import { formatAgo } from '@/location/time';
import { permissionsFor } from '@/permissions/catalog';
import { currentPlatform } from '@/permissions/system';
import { usePermissions } from '@/permissions/use-permissions';
import { Button, Divider, Icon, Screen, Text, type IconName } from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { HeaderArt, IdentityHeader, useIdentityHeaderOptions } from '@/ui/IdentityHeader';
import { radius, spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

const AREA: Record<HealthArea['id'], { icon: IconName; href?: Href }> = {
  connection: { icon: 'wifi' },
  permissions: { icon: 'shield-checkmark-outline', href: '/settings/permissions' },
  location: { icon: 'location-outline', href: '/pause' },
  app: { icon: 'sparkles-outline', href: '/settings/about' },
};

export default function Diagnostics() {
  const t = useTheme();
  const headerOptions = useIdentityHeaderOptions();
  const online = useOnline();
  const permissions = usePermissions();
  const [copied, setCopied] = useState(false);
  const info = collectDiagnostics(online, permissions.data);
  const required = permissionsFor(currentPlatform)
    .filter((p) => p.requirement === 'required')
    .map((p) => p.id);
  const areas = diagnosticHealth(info, required);
  const issues = areas.filter((a) => a.status === 'warn').length;
  const granted = info.permissions.filter((p) => p.state === 'granted').length;

  async function copy() {
    await Clipboard.setStringAsync(buildReport(collectDiagnostics(online, permissions.data)));
    haptics.success();
    setCopied(true);
    AccessibilityInfo.announceForAccessibility('Informe copiado');
    setTimeout(() => setCopied(false), 2500);
  }

  const tone = (s: HealthArea['status']) =>
    s === 'ok' ? t.colors.ok : s === 'warn' ? t.colors.warn : t.colors.subtle;
  const soft = (s: HealthArea['status']) =>
    s === 'ok' ? t.colors.okSoft : s === 'warn' ? t.colors.warnSoft : t.colors.surfaceAlt;
  const permTone = (s: string | undefined) =>
    s === 'granted' ? 'ok' : s === 'undetermined' || !s ? 'neutral' : 'warn';

  return (
    <Screen>
      <Stack.Screen options={{ title: '', ...headerOptions }} />
      <IdentityHeader
        art={<HeaderArt name="headerDiagnostics" />}
        bleed={spacing.lg}
        style={styles.header}
      >
        <View style={styles.heroText}>
          <Text variant="title" accessibilityRole="header">
            Diagnóstico
          </Text>
          <Text tone="muted">Así está tu Presence.</Text>
        </View>
      </IdentityHeader>

      <View
        style={[
          styles.summary,
          { backgroundColor: t.colors.surface, borderColor: t.colors.border },
        ]}
      >
        <View style={styles.summaryHead}>
          <View style={[styles.summaryBadge, { backgroundColor: soft(issues ? 'warn' : 'ok') }]}>
            <Icon
              name={issues ? 'alert-circle' : 'checkmark-circle'}
              size={24}
              color={tone(issues ? 'warn' : 'ok')}
            />
          </View>
          <View style={styles.flex}>
            <Text variant="subheading">
              {issues === 0
                ? 'Todo en orden'
                : issues === 1
                  ? '1 cosa por revisar'
                  : `${issues} cosas por revisar`}
            </Text>
            <Text variant="caption" tone="muted">
              Toca un área para revisarla.
            </Text>
          </View>
        </View>
        <View style={styles.grid}>
          {areas.map((a) => {
            const meta = AREA[a.id];
            const icon = a.id === 'connection' && !online ? 'cloud-offline-outline' : meta.icon;
            return (
              <Pressable
                key={a.id}
                accessibilityRole={meta.href ? 'button' : undefined}
                accessibilityLabel={`${a.label}: ${a.value}`}
                disabled={!meta.href}
                onPress={() => {
                  if (!meta.href) return;
                  haptics.tap();
                  router.push(meta.href);
                }}
                style={({ pressed }) => [
                  styles.tile,
                  { backgroundColor: t.colors.surfaceAlt },
                  pressed && styles.pressed,
                ]}
              >
                <View style={styles.tileTop}>
                  <View style={[styles.tileIcon, { backgroundColor: soft(a.status) }]}>
                    <Icon name={icon} size={18} color={tone(a.status)} />
                  </View>
                  {meta.href ? (
                    <Icon name="chevron-forward" size={14} color={t.colors.subtle} />
                  ) : null}
                </View>
                <Text variant="caption" tone="muted">
                  {a.label}
                </Text>
                <Text variant="bodyStrong" numberOfLines={1} color={tone(a.status)}>
                  {a.value}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <Group title="Permisos" aside={`${granted} de ${info.permissions.length}`}>
        <View style={[styles.bar, { backgroundColor: t.colors.surfaceAlt }]}>
          <View
            style={[
              styles.barFill,
              {
                backgroundColor: granted === info.permissions.length ? t.colors.ok : t.colors.warn,
                width: `${(granted / Math.max(1, info.permissions.length)) * 100}%`,
              },
            ]}
          />
        </View>
        {info.permissions.map((p) => {
          const s = permTone(p.state);
          return (
            <View key={p.id} style={styles.row}>
              <Text style={styles.flex} numberOfLines={1}>
                {p.label}
              </Text>
              <View style={[styles.pill, { backgroundColor: soft(s) }]}>
                <Text variant="caption" color={tone(s)} style={styles.pillText}>
                  {permissionStateText(p.state)}
                </Text>
              </View>
            </View>
          );
        })}
      </Group>

      <Group title="Ubicación">
        <Row
          first
          icon={info.paused ? 'pause-circle-outline' : 'radio-outline'}
          label="Estado"
          value={info.paused ? 'En pausa' : 'Compartiendo'}
        />
        <Row
          icon="speedometer-outline"
          label="Modo"
          value={info.sharingMode === 'ahorro' ? 'Ahorro de batería' : 'Normal'}
        />
        <Row
          icon="cloud-upload-outline"
          label="Última subida"
          value={info.lastUpload ? formatAgo(info.lastUpload.toISOString()) : 'Ninguna'}
        />
        <Row icon="layers-outline" label="En espera" value={String(info.queued)} />
      </Group>

      <Group title="App y teléfono">
        <Row first icon="apps-outline" label="Versión" value={info.appVersion} />
        <Row icon="sparkles-outline" label="Novedades" value={info.releaseId} />
        <Row icon="construct-outline" label="Compilación" value={info.build ?? '—'} />
        <Row
          icon="cloud-download-outline"
          label="Actualización"
          value={info.updateId ? `OTA ${info.updateId}` : 'Instalada'}
        />
        <Row
          icon="phone-portrait-outline"
          label="Sistema"
          value={`${info.platform} ${info.osVersion}`}
        />
        {info.device ? (
          <Row icon="hardware-chip-outline" label="Modelo" value={info.device} />
        ) : null}
      </Group>

      <View style={styles.actions}>
        <View style={styles.actionRow}>
          <View style={styles.flex}>
            <Button
              label={copied ? 'Copiado' : 'Copiar'}
              icon={copied ? 'checkmark' : 'copy-outline'}
              pill
              onPress={() => void copy()}
            />
          </View>
          <View style={styles.flex}>
            <Button
              label="Compartir"
              icon="share-outline"
              variant="secondary"
              pill
              onPress={() =>
                void Share.share({
                  message: buildReport(collectDiagnostics(online, permissions.data)),
                })
              }
            />
          </View>
        </View>
        <View style={styles.never}>
          <Icon name="shield-checkmark" size={14} color={t.colors.ok} />
          <Text variant="caption" tone="subtle">
            Sin ubicación, mensajes ni nombres.
          </Text>
        </View>
      </View>
    </Screen>
  );
}

function Group({
  title,
  aside,
  children,
}: {
  title: string;
  aside?: string;
  children: React.ReactNode;
}) {
  const t = useTheme();
  return (
    <View style={styles.group}>
      <View style={styles.groupHead}>
        <Text variant="overline" tone="subtle" style={styles.flex}>
          {title}
        </Text>
        {aside ? (
          <Text variant="caption" tone="subtle">
            {aside}
          </Text>
        ) : null}
      </View>
      <View
        style={[styles.card, { backgroundColor: t.colors.surface, borderColor: t.colors.border }]}
      >
        {children}
      </View>
    </View>
  );
}

function Row({
  icon,
  label,
  value,
  first,
}: {
  icon: IconName;
  label: string;
  value: string;
  first?: boolean;
}) {
  const t = useTheme();
  return (
    <>
      {first ? null : <Divider inset={spacing.md} />}
      <View style={styles.row}>
        <Icon name={icon} size={18} color={t.colors.muted} />
        <Text style={styles.flex}>{label}</Text>
        <Text variant="label" tone="muted" numberOfLines={1} style={styles.value}>
          {value}
        </Text>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  pressed: { opacity: 0.75, transform: [{ scale: 0.98 }] },
  header: { marginTop: -spacing.lg },
  heroText: { gap: spacing.xs, maxWidth: '58%' },
  summary: {
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.xl,
    borderWidth: StyleSheet.hairlineWidth,
  },
  summaryHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  summaryBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  tile: { flexBasis: '47%', flexGrow: 1, gap: 2, padding: spacing.md - 4, borderRadius: radius.lg },
  tileTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  tileIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  group: { gap: spacing.sm },
  groupHead: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.xs },
  card: {
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  bar: {
    height: 6,
    borderRadius: 3,
    margin: spacing.md,
    marginBottom: spacing.xs,
    overflow: 'hidden',
  },
  barFill: { height: 6, borderRadius: 3 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 48,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  value: { maxWidth: '55%' },
  pill: { paddingHorizontal: spacing.sm, paddingVertical: 3, borderRadius: radius.pill },
  pillText: { fontWeight: '600' },
  actions: { gap: spacing.sm, marginTop: spacing.xs },
  actionRow: { flexDirection: 'row', gap: spacing.sm },
  never: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
});
