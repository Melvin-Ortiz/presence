import Constants from 'expo-constants';
import { router, Stack } from 'expo-router';
import * as Updates from 'expo-updates';
import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { Linking, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  AboutHero,
  AboutSectionTitle,
  ListCard,
  ReleaseHighlights,
  UpdateStatusCard,
  ValuesSection,
  VersionHistoryRow,
} from '@/features/about/AboutParts';
import {
  formatCheckTime,
  lastCheck,
  saveLastCheck,
  updateView,
  type UpdateStatus,
} from '@/features/about/update-state';
import { installApk, useApkInstall } from '@/lib/apk-install';
import { formatSize, useNewApk } from '@/lib/apk-updates';
import { describeRunning } from '@/lib/app-updates';
import {
  hasUnseenRelease,
  LATEST_RELEASE,
  markReleaseSeen,
  RELEASES,
  releaseFromManifest,
  type Release,
} from '@/lib/changelog';
import { OwnershipCard } from '@/legal/OwnershipCard';
import { useOnline } from '@/lib/network';
import { ActionSheet } from '@/ui/ActionSheet';
import { Divider, Icon, ListRow, Text, type IconName } from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { useIdentityHeaderOptions } from '@/ui/IdentityHeader';
import { spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

const LINKS: { icon: IconName; title: string; subtitle: string; href: string }[] = [
  {
    icon: 'help-circle-outline',
    title: 'Centro de ayuda',
    subtitle: 'Respuestas a las dudas más comunes',
    href: '/settings/help',
  },
  {
    icon: 'bug-outline',
    title: 'Informar de un problema',
    subtitle: 'Cuéntanos qué falla',
    href: '/settings/report',
  },
  {
    icon: 'file-tray-outline',
    title: 'Mis consultas',
    subtitle: 'Respuestas del equipo de soporte',
    href: '/settings/support',
  },
  {
    icon: 'pulse-outline',
    title: 'Diagnóstico de la app',
    subtitle: 'Estado de la app en este teléfono',
    href: '/settings/diagnostics',
  },
  {
    icon: 'shield-checkmark-outline',
    title: 'Privacidad y datos',
    subtitle: 'Tus datos y cómo controlarlos',
    href: '/settings/privacy',
  },
  {
    icon: 'document-text-outline',
    title: 'Términos de uso',
    subtitle: 'Las reglas básicas, en lenguaje claro',
    href: '/settings/terms',
  },
];

const LEGAL_LINKS: { icon: IconName; title: string; subtitle: string; href: string }[] = [
  {
    icon: 'library-outline',
    title: 'Documentos legales',
    subtitle: 'Términos, privacidad y 6 más',
    href: '/legal',
  },
  {
    icon: 'code-slash-outline',
    title: 'Licencias de terceros',
    subtitle: 'El código libre que usamos',
    href: '/settings/licenses',
  },
];

const HISTORY_SHOWN = 4;
const BLEED = spacing.md;

export default function About() {
  const t = useTheme();
  const online = useOnline();
  const headerOptions = useIdentityHeaderOptions();
  const version = Constants.expoConfig?.version ?? '';
  const service = Updates.useUpdates();
  const [status, setStatus] = useState<UpdateStatus>(Updates.isEnabled ? 'idle' : 'disabled');
  const [notes, setNotes] = useState<Release | null>(null);
  const [checkedAt, setCheckedAt] = useState(() =>
    lastCheck(service.lastCheckForUpdateTimeSinceRestart),
  );
  const [howTo, setHowTo] = useState(false);
  const [isNew] = useState(() => hasUnseenRelease());
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const highlightsY = useRef(0);

  useEffect(() => {
    markReleaseSeen();
  }, []);

  // What the update service already knows (automatic checks) wins over an idle card.
  let shown: UpdateStatus = status;
  if (Updates.isEnabled && service.isUpdatePending) shown = 'ready';
  else if (status === 'idle' && service.isUpdateAvailable) shown = 'available';
  const availableNotes = notes ?? releaseFromManifest(service.availableUpdate?.manifest);
  const view = updateView(shown, availableNotes?.id);
  const { apk: newApk } = useNewApk();
  const install = useApkInstall();

  async function check() {
    if (!online) {
      setStatus('offline');
      return;
    }
    setStatus('checking');
    try {
      const result = await Updates.checkForUpdateAsync();
      const now = new Date();
      saveLastCheck(now);
      setCheckedAt(now);
      if (result.isAvailable) {
        setNotes(releaseFromManifest(result.manifest));
        setStatus('available');
        haptics.success();
      } else {
        setStatus('upToDate');
      }
    } catch {
      setStatus(online ? 'error' : 'offline');
    }
  }

  async function download() {
    setStatus('downloading');
    try {
      await Updates.fetchUpdateAsync();
      haptics.success();
      setStatus('ready');
    } catch {
      setStatus(online ? 'error' : 'offline');
    }
  }

  function onAction() {
    switch (view.action?.kind) {
      case 'download':
        void download();
        return;
      case 'install':
        haptics.impact();
        void Updates.reloadAsync();
        return;
      default:
        void check();
    }
  }

  const running = Updates.isEnabled
    ? describeRunning(version, Updates.createdAt, Updates.isEmbeddedLaunch)
    : `${version} · compilación de desarrollo`;

  return (
    <SafeAreaView
      edges={['bottom', 'left', 'right']}
      style={[styles.flex, { backgroundColor: t.colors.background }]}
    >
      <Stack.Screen options={headerOptions} />
      <ScrollView ref={scroll} contentContainerStyle={styles.content}>
        <AboutHero
          version={LATEST_RELEASE?.id ?? version}
          verified={Updates.isEnabled}
          bleed={BLEED}
          onPressChangelog={() =>
            scroll.current?.scrollTo({ y: Math.max(0, highlightsY.current - 12), animated: true })
          }
        />

        <View style={styles.section}>
          <AboutSectionTitle title="Lo que nos define" icon="flag-outline" />
          <ValuesSection />
        </View>

        <UpdateStatusCard
          view={view}
          running={running}
          lastChecked={checkedAt ? formatCheckTime(checkedAt) : null}
          notes={availableNotes}
          onAction={onAction}
          onHowItWorks={() => setHowTo(true)}
        />

        {newApk ? (
          <ListCard>
            <ListRow
              icon="download-outline"
              title={`Instalar la versión ${newApk.version}`}
              subtitle={
                Platform.OS === 'ios'
                  ? 'En iPhone se instala desde el computador con Sideloadly, encima de la que tienes. No perderás nada.'
                  : install.phase === 'downloading'
                    ? `Descargando${install.percent == null ? '…' : ` · ${install.percent}%`}`
                    : install.phase === 'opening'
                      ? 'Abriendo el instalador…'
                      : `Se descarga aquí y Android te pide confirmar${formatSize(newApk.size) ? ` (${formatSize(newApk.size)})` : ''}. No perderás nada.`
              }
              onPress={
                Platform.OS === 'ios'
                  ? () => {
                      haptics.impact();
                      void Linking.openURL(newApk.url).catch(() => undefined);
                    }
                  : install.phase === 'idle'
                    ? () => {
                        haptics.impact();
                        void installApk(newApk);
                      }
                    : undefined
              }
            />
          </ListCard>
        ) : null}

        <View
          style={styles.section}
          onLayout={(e) => {
            highlightsY.current = e.nativeEvent.layout.y;
          }}
        >
          <AboutSectionTitle title="Novedades de esta versión" icon="rocket-outline" />
          <ReleaseHighlights
            release={LATEST_RELEASE}
            isNew={isNew}
            onViewAll={() => router.push('/settings/releases')}
          />
        </View>

        <View style={styles.section}>
          <AboutSectionTitle title="Historial de versiones" icon="time-outline" />
          <ListCard>
            {RELEASES.length === 0 ? (
              <View style={styles.empty}>
                <Text tone="muted">Todavía no hay novedades publicadas.</Text>
              </View>
            ) : null}
            {RELEASES.slice(0, HISTORY_SHOWN).map((r, i) => (
              <View key={r.id}>
                {i > 0 ? <Divider inset={16} /> : null}
                <VersionHistoryRow
                  release={r}
                  current={r.id === LATEST_RELEASE?.id}
                  onPress={() =>
                    router.push({ pathname: '/settings/releases', params: { open: r.id } })
                  }
                />
              </View>
            ))}
            {RELEASES.length > HISTORY_SHOWN ? (
              <>
                <Divider inset={16} />
                <ListRow
                  icon="albums-outline"
                  title="Ver todas las versiones"
                  subtitle={`${RELEASES.length} versiones desde el lanzamiento`}
                  onPress={() => router.push('/settings/releases')}
                />
              </>
            ) : null}
          </ListCard>
        </View>

        <View style={styles.section}>
          <AboutSectionTitle title="Ayuda y transparencia" icon="information-circle-outline" />
          <ListCard>
            {LINKS.map((l, i) => (
              <View key={l.href}>
                {i > 0 ? <Divider inset={60} /> : null}
                <ListRow
                  icon={l.icon}
                  title={l.title}
                  subtitle={l.subtitle}
                  onPress={() => router.push(l.href as never)}
                />
              </View>
            ))}
          </ListCard>
        </View>

        <View style={styles.section}>
          <AboutSectionTitle title="Titularidad y legal" icon="ribbon-outline" />
          <OwnershipCard version={LATEST_RELEASE?.id ?? version} />
          <ListCard>
            {LEGAL_LINKS.map((l, i) => (
              <View key={l.href}>
                {i > 0 ? <Divider inset={60} /> : null}
                <ListRow
                  icon={l.icon}
                  title={l.title}
                  subtitle={l.subtitle}
                  onPress={() => router.push(l.href as never)}
                />
              </View>
            ))}
          </ListCard>
        </View>

        <Text variant="caption" tone="subtle" align="center" style={styles.footer}>
          Hecho para mantenerte cerca, sin renunciar a tu privacidad.
        </Text>
      </ScrollView>

      <ActionSheet
        visible={howTo}
        onClose={() => setHowTo(false)}
        header={<HowUpdatesWork />}
        actions={[{ id: 'ok', label: 'Entendido', icon: 'checkmark', onPress: () => undefined }]}
      />
    </SafeAreaView>
  );
}

const HOW_TO: { icon: IconName; title: string; text: string }[] = [
  {
    icon: 'flash-outline',
    title: 'Mejoras de pantallas y funciones',
    text: 'Se buscan al abrir la app y cada 30 min. Se aplican al reiniciar.',
  },
  {
    icon: 'phone-portrait-outline',
    title: 'Versiones nuevas de la app',
    text: 'Algunas requieren instalar un APK nuevo o, en iPhone, volver a pasar el IPA por Sideloadly.',
  },
  {
    icon: 'hand-left-outline',
    title: 'Sin sorpresas',
    text: 'Presence nunca instala una versión nueva de la app por su cuenta.',
  },
];

function HowUpdatesWork() {
  const t = useTheme();
  return (
    <View style={styles.howTo}>
      <Text variant="subheading">¿Cómo funcionan?</Text>
      {HOW_TO.map((i) => (
        <View key={i.title} style={styles.howRow}>
          <Icon name={i.icon} size={20} color={t.colors.primary} />
          <View style={styles.flex}>
            <Text variant="bodyStrong">{i.title}</Text>
            <Text variant="caption" tone="muted">
              {i.text}
            </Text>
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: {
    paddingHorizontal: BLEED,
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
    gap: 24,
  },
  section: { gap: spacing.sm + 4 },
  empty: { padding: spacing.md },
  footer: { marginTop: spacing.sm },
  howTo: {
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
  },
  howRow: { flexDirection: 'row', gap: spacing.sm + 4, alignItems: 'flex-start' },
});
