import Constants from 'expo-constants';
import * as Updates from 'expo-updates';
import { useState } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { describeRunning, downloadUpdate } from '@/lib/app-updates';
import { toUserMessage } from '@/lib/errors';
import { LATEST_RELEASE, markReleaseSeen, RELEASES, releaseDate } from '@/lib/changelog';
import { formatAgo } from '@/location/time';
import { Button, Divider, Icon, ListRow, Screen, Section, Text } from '@/ui/components';
import { radius, spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';
import { ChangeList } from '@/ui/UpdateSheet';
import { haptics } from '@/ui/haptics';

// Everything here is free and open: no ads, no tracking, no paid services (docs/07).
export default function About() {
  const t = useTheme();
  const version = Constants.expoConfig?.version ?? '';
  const { isChecking, isDownloading, isUpdatePending, lastCheckForUpdateTimeSinceRestart } =
    Updates.useUpdates();
  const [status, setStatus] = useState<{ text: string; tone: 'ok' | 'danger' | 'muted' } | null>(
    null,
  );
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState<string>(LATEST_RELEASE.id);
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
      <View style={styles.hero}>
        <LinearGradient
          colors={t.colors.gradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.logo}
        >
          <Icon name="location" size={40} color="#FFFFFF" />
        </LinearGradient>
        <Text variant="title" accessibilityRole="header">
          Presence
        </Text>
        <Text tone="muted" align="center" style={styles.lead}>
          Ubicación en tiempo real y chat para tus círculos de confianza.
        </Text>
        <View style={[styles.versionChip, { backgroundColor: t.colors.primarySoft }]}>
          <Text variant="label" tone="primary">
            {`Versión ${version} · ${LATEST_RELEASE.id}`}
          </Text>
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
        {RELEASES.map((r, i) => {
          const expanded = open === r.id;
          return (
            <View key={r.id}>
              {i > 0 ? <Divider inset={16} /> : null}
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded }}
                accessibilityLabel={`${r.title}, ${releaseDate(r.date)}`}
                onPress={() => {
                  haptics.tap();
                  setOpen(expanded ? '' : r.id);
                }}
                style={({ pressed }) => [styles.release, pressed && { opacity: 0.8 }]}
              >
                <View style={styles.releaseHead}>
                  <View style={styles.flex}>
                    <View style={styles.releaseTitle}>
                      <Text variant="bodyStrong" style={styles.shrink}>
                        {r.title}
                      </Text>
                      {i === 0 ? (
                        <View style={[styles.current, { backgroundColor: t.colors.okSoft }]}>
                          <Text variant="caption" color={t.colors.ok}>
                            Actual
                          </Text>
                        </View>
                      ) : null}
                    </View>
                    <Text variant="caption" tone="subtle">
                      {`${r.id} · ${releaseDate(r.date)} · ${r.changes.length} ${
                        r.changes.length === 1 ? 'cambio' : 'cambios'
                      }`}
                    </Text>
                  </View>
                  <Icon
                    name={expanded ? 'chevron-up' : 'chevron-down'}
                    size={18}
                    color={t.colors.subtle}
                  />
                </View>
                {expanded ? <ChangeList release={r} /> : null}
              </Pressable>
            </View>
          );
        })}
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
  shrink: { flexShrink: 1 },
  hero: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.md },
  logo: {
    width: 80,
    height: 80,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  lead: { maxWidth: 300 },
  versionChip: { paddingHorizontal: spacing.sm + 4, paddingVertical: 4, borderRadius: radius.pill },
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
  release: { paddingVertical: spacing.sm + 4, paddingHorizontal: spacing.md, gap: spacing.sm + 4 },
  releaseHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  releaseTitle: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  current: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.pill },
});
