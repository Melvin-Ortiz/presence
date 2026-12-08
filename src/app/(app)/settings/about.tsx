import Constants from 'expo-constants';
import { LinearGradient } from 'expo-linear-gradient';
import * as Updates from 'expo-updates';
import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';

import { describeRunning, downloadUpdate } from '@/lib/app-updates';
import { toUserMessage } from '@/lib/errors';
import { LATEST_RELEASE, markReleaseSeen, RELEASES } from '@/lib/changelog';
import { formatAgo } from '@/location/time';
import { BrandMark } from '@/ui/BrandMark';
import { withAlpha } from '@/ui/color';
import { Button, Divider, Icon, ListRow, Screen, Section, Text } from '@/ui/components';
import { radius, spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';
import { ReleaseList } from '@/features/settings/ReleaseList';
import { haptics } from '@/ui/haptics';

const PILLARS = [
  { icon: 'lock-closed-outline', label: 'Privado' },
  { icon: 'flash-outline', label: 'En tiempo real' },
  { icon: 'heart-outline', label: 'Gratis, sin anuncios' },
] as const;

// Everything here is free and open: no ads, no tracking, no paid services (docs/07).
export default function About() {
  const t = useTheme();
  const dark = t.scheme === 'dark';
  const version = Constants.expoConfig?.version ?? '';
  const { isChecking, isDownloading, isUpdatePending, lastCheckForUpdateTimeSinceRestart } =
    Updates.useUpdates();
  const [status, setStatus] = useState<{ text: string; tone: 'ok' | 'danger' | 'muted' } | null>(
    null,
  );
  const [busy, setBusy] = useState(false);
  const working = busy || isChecking || isDownloading;

  async function onCheck() {
    setBusy(true);
    setStatus({ text: 'Buscando…', tone: 'muted' });
    try {
      const ready = await downloadUpdate();
      if (ready) {
        haptics.success();
        setStatus({ text: 'Descargada. Reiniciando…', tone: 'ok' });
        markReleaseSeen();
        await Updates.reloadAsync();
      } else {
        setStatus({ text: 'Ya tienes la última versión.', tone: 'ok' });
      }
    } catch (e) {
      setStatus({ text: toUserMessage(e), tone: 'danger' });
    } finally {
      setBusy(false);
    }
  }

  const running = Updates.isEnabled
    ? describeRunning(version, Updates.createdAt, Updates.isEmbeddedLaunch)
    : 'Modo desarrollo: sin actualizaciones';
  const checked = lastCheckForUpdateTimeSinceRestart
    ? `Última comprobación: ${formatAgo(lastCheckForUpdateTimeSinceRestart.toISOString())}`
    : 'Se comprueba sola al abrir la app y cada 30 minutos.';

  return (
    <Screen>
      <View style={[styles.hero, { borderColor: withAlpha(t.colors.primary, dark ? 0.28 : 0.16) }]}>
        <LinearGradient
          colors={[
            withAlpha(t.colors.primary, dark ? 0.3 : 0.14),
            withAlpha(t.colors.accent, dark ? 0.12 : 0.06),
            withAlpha(t.colors.surface, dark ? 0.6 : 0.9),
          ]}
          locations={[0, 0.55, 1]}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        {/* Concentric rings echo the ring under the pin in the logo. */}
        {[300, 220, 150].map((d, i) => (
          <View
            key={d}
            pointerEvents="none"
            style={[
              styles.ring,
              {
                width: d,
                height: d,
                borderRadius: d / 2,
                marginLeft: -d / 2,
                top: 80 - d / 2,
                borderColor: withAlpha(t.colors.primary, (dark ? 0.2 : 0.12) + i * 0.06),
              },
            ]}
          />
        ))}
        <View style={styles.logoWrap}>
          <BrandMark size={112} />
        </View>
        <Text variant="display" accessibilityRole="header">
          Presence
        </Text>
        <Text tone="muted" align="center" style={styles.lead}>
          Ubicación en tiempo real y chat para tus círculos de confianza.
        </Text>
        <View
          style={[
            styles.versionChip,
            {
              backgroundColor: withAlpha(t.colors.surface, dark ? 0.7 : 0.85),
              borderColor: withAlpha(t.colors.primary, dark ? 0.4 : 0.22),
            },
          ]}
        >
          <View style={[styles.dot, { backgroundColor: t.colors.ok }]} />
          <Text variant="label" tone="primary">{`Versión ${LATEST_RELEASE.id}`}</Text>
          <Text variant="caption" tone="muted">{`· ${LATEST_RELEASE.title}`}</Text>
        </View>
        <View style={[styles.pillars, { borderTopColor: withAlpha(t.colors.primary, 0.18) }]}>
          {PILLARS.map((p) => (
            <View key={p.label} style={styles.pillar}>
              <Icon name={p.icon} size={20} color={t.colors.primary} />
              <Text variant="caption" tone="muted" align="center">
                {p.label}
              </Text>
            </View>
          ))}
        </View>
      </View>

      <View
        style={[styles.card, { backgroundColor: t.colors.surface, borderColor: t.colors.border }]}
      >
        <View style={styles.cardHead}>
          <View
            style={[
              styles.cardIcon,
              { backgroundColor: isUpdatePending ? t.colors.okSoft : t.colors.primarySoft },
            ]}
          >
            <Icon
              name={isUpdatePending ? 'rocket-outline' : 'cloud-download-outline'}
              size={22}
              color={isUpdatePending ? t.colors.ok : t.colors.primary}
            />
          </View>
          <View style={styles.flex}>
            <Text variant="bodyStrong">
              {isUpdatePending
                ? 'Actualización lista para instalar'
                : 'Actualizaciones automáticas'}
            </Text>
            <Text variant="caption" tone="muted">
              {running}
            </Text>
          </View>
        </View>
        {status ? (
          <Text
            variant="caption"
            color={
              status.tone === 'ok'
                ? t.colors.ok
                : status.tone === 'danger'
                  ? t.colors.danger
                  : t.colors.muted
            }
          >
            {status.text}
          </Text>
        ) : (
          <Text variant="caption" tone="subtle">
            {checked}
          </Text>
        )}
        <Button
          label={
            isUpdatePending
              ? 'Instalar ahora'
              : working
                ? isDownloading
                  ? 'Descargando…'
                  : 'Buscando…'
                : 'Buscar actualizaciones'
          }
          icon={isUpdatePending ? 'refresh' : 'search'}
          size="md"
          loading={working && !isUpdatePending}
          disabled={!Updates.isEnabled}
          onPress={() => {
            if (isUpdatePending) {
              haptics.impact();
              void Updates.reloadAsync();
            } else void onCheck();
          }}
        />
        <Text variant="caption" tone="subtle">
          Los cambios de pantallas y funciones llegan solos. Los que tocan permisos o partes nativas
          necesitan instalar un APK o IPA nuevo.
        </Text>
      </View>

      <Section title="Historial de versiones">
        <ReleaseList releases={RELEASES.slice(0, 3)} />
        <Divider />
        <ListRow
          icon="albums-outline"
          title="Ver todas las versiones"
          subtitle={`${RELEASES.length} versiones desde el lanzamiento`}
          onPress={() => router.push('/settings/releases')}
        />
      </Section>
      <Section
        title="Tu privacidad"
        footer="Puedes pausar cuando quieras y eliminar tu cuenta desde Ajustes; se borran todos tus datos."
      >
        <ListRow
          icon="eye-off-outline"
          title="Solo tus círculos te ven"
          subtitle="Nadie fuera de tus círculos puede ver tu ubicación ni tu perfil."
        />
        <Divider inset={60} />
        <ListRow
          icon="time-outline"
          title="Historial de 7 días"
          subtitle="Los puntos más antiguos se borran solos cada día."
        />
        <Divider inset={60} />
        <ListRow
          icon="ban-outline"
          title="Sin anuncios ni rastreo"
          subtitle="Presence no vende datos ni usa servicios de publicidad."
        />
      </Section>
      <Section title="Créditos">
        <ListRow
          icon="map-outline"
          title="Mapas"
          subtitle="© OpenStreetMap contributors · OpenFreeMap"
          onPress={() => Linking.openURL('https://www.openstreetmap.org/copyright')}
        />
        <Divider inset={60} />
        <ListRow
          icon="text-outline"
          title="Tipografía Inter"
          subtitle="SIL Open Font License"
          onPress={() => Linking.openURL('https://rsms.me/inter/')}
        />
        <Divider inset={60} />
        <ListRow
          icon="notifications-outline"
          title="Avisos con ntfy"
          subtitle="ntfy.sh, código abierto"
          onPress={() => Linking.openURL('https://ntfy.sh')}
        />
      </Section>
      <Text variant="caption" tone="subtle" align="center">
        Hecho con cariño para estar cerca de los tuyos.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  hero: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingTop: spacing.lg,
    paddingHorizontal: spacing.md,
    borderRadius: radius.xl,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  ring: { position: 'absolute', left: '50%', borderWidth: 1 },
  logoWrap: { marginBottom: spacing.xs },
  lead: { maxWidth: 300 },
  versionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: spacing.xs,
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: 6,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  dot: { width: 7, height: 7, borderRadius: 4 },
  pillars: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    marginTop: spacing.md,
    paddingVertical: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  pillar: { flex: 1, alignItems: 'center', gap: 6 },
  card: {
    gap: spacing.sm + 4,
    padding: spacing.md,
    borderRadius: radius.xl,
    borderWidth: StyleSheet.hairlineWidth,
  },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm + 4 },
  cardIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
