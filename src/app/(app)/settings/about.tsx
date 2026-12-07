import Constants from 'expo-constants';
import * as Updates from 'expo-updates';
import { useState } from 'react';
import { Linking } from 'react-native';

import { describeRunning, downloadUpdate } from '@/lib/app-updates';
import { toUserMessage } from '@/lib/errors';
import { Divider, EmptyState, ListRow, Screen, Section, Text } from '@/ui/components';
import { haptics } from '@/ui/haptics';

// Everything here is free and open: no ads, no tracking, no paid services (docs/07).
export default function About() {
  const version = Constants.expoConfig?.version ?? '';
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onCheck() {
    setBusy(true);
    setStatus('Buscando…');
    try {
      const ready = await downloadUpdate();
      if (ready) {
        haptics.success();
        setStatus('Descargada. Reiniciando…');
        await Updates.reloadAsync();
      } else {
        setStatus('Ya tienes la última versión.');
      }
    } catch (e) {
      setStatus(toUserMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <EmptyState
        icon="location"
        title="Presence"
        body={`Versión ${version}. Ubicación en tiempo real y chat para tus círculos de confianza.`}
      />
      <Section
        title="Actualizaciones"
        footer="Los cambios de pantallas y funciones llegan solos al abrir la app. Los que tocan permisos o partes nativas necesitan instalar un APK o IPA nuevo."
      >
        <ListRow
          icon="cloud-download-outline"
          title={busy ? 'Buscando…' : 'Buscar actualizaciones'}
          subtitle={
            status ??
            (Updates.isEnabled
              ? describeRunning(version, Updates.createdAt, Updates.isEmbeddedLaunch)
              : 'No disponible en modo desarrollo')
          }
          onPress={Updates.isEnabled && !busy ? () => void onCheck() : undefined}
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
