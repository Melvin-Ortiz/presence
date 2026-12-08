import * as Clipboard from 'expo-clipboard';
import { useState } from 'react';
import { AccessibilityInfo, Share, StyleSheet, View } from 'react-native';

import { collectDiagnostics } from '@/features/about/collect';
import { buildReport, permissionStateText } from '@/features/about/diagnostics';
import { useOnline } from '@/lib/network';
import { formatAgo } from '@/location/time';
import { usePermissions } from '@/permissions/use-permissions';
import { Button, Divider, ListRow, Screen, Section, Text } from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

export default function Diagnostics() {
  const t = useTheme();
  const online = useOnline();
  const permissions = usePermissions();
  const [copied, setCopied] = useState(false);
  const info = collectDiagnostics(online, permissions.data);

  async function copy() {
    await Clipboard.setStringAsync(buildReport(collectDiagnostics(online, permissions.data)));
    haptics.success();
    setCopied(true);
    AccessibilityInfo.announceForAccessibility('Informe copiado');
    setTimeout(() => setCopied(false), 2500);
  }

  const stateColor = (s: string | undefined) =>
    s === 'granted' ? t.colors.ok : s === 'undetermined' || !s ? t.colors.muted : t.colors.warn;

  return (
    <Screen>
      <Text tone="muted" style={styles.lead}>
        Información técnica de Presence en este teléfono. No incluye tu ubicación, tus mensajes,
        nombres de personas ni códigos de invitación.
      </Text>
      <Section title="App">
        <ListRow icon="apps-outline" title="Versión" value={info.appVersion} />
        <Divider inset={60} />
        <ListRow icon="sparkles-outline" title="Novedades" value={info.releaseId} />
        <Divider inset={60} />
        <ListRow icon="construct-outline" title="Compilación" value={info.build ?? '—'} />
        <Divider inset={60} />
        <ListRow
          icon="cloud-download-outline"
          title="Actualización"
          value={info.updateId ? `OTA ${info.updateId}` : 'Instalada'}
        />
      </Section>
      <Section title="Teléfono">
        <ListRow
          icon="phone-portrait-outline"
          title="Sistema"
          value={`${info.platform} ${info.osVersion}`}
        />
        {info.device ? (
          <>
            <Divider inset={60} />
            <ListRow icon="hardware-chip-outline" title="Modelo" value={info.device} />
          </>
        ) : null}
        <Divider inset={60} />
        <ListRow
          icon={online ? 'wifi-outline' : 'cloud-offline-outline'}
          title="Conexión"
          value={online ? 'En línea' : 'Sin conexión'}
        />
      </Section>
      <Section title="Permisos">
        {info.permissions.map((p, i) => (
          <View key={p.id}>
            {i > 0 ? <Divider inset={16} /> : null}
            <View style={styles.permRow}>
              <Text style={styles.flex}>{p.label}</Text>
              <Text variant="label" color={stateColor(p.state)}>
                {permissionStateText(p.state)}
              </Text>
            </View>
          </View>
        ))}
      </Section>
      <Section title="Ubicación">
        <ListRow
          icon={info.paused ? 'pause-circle-outline' : 'radio-outline'}
          title="Estado"
          value={info.paused ? 'En pausa' : 'Compartiendo'}
        />
        <Divider inset={60} />
        <ListRow
          icon="speedometer-outline"
          title="Modo"
          value={info.sharingMode === 'ahorro' ? 'Ahorro de batería' : 'Normal'}
        />
        <Divider inset={60} />
        <ListRow
          icon="cloud-upload-outline"
          title="Última subida"
          value={info.lastUpload ? formatAgo(info.lastUpload.toISOString()) : 'Ninguna'}
        />
        <Divider inset={60} />
        <ListRow icon="layers-outline" title="Puntos en cola" value={String(info.queued)} />
      </Section>
      <View style={styles.actions}>
        <Button
          label={copied ? 'Informe copiado' : 'Copiar informe'}
          icon={copied ? 'checkmark' : 'copy-outline'}
          onPress={() => void copy()}
        />
        <Button
          label="Compartir informe"
          icon="share-outline"
          variant="secondary"
          onPress={() =>
            void Share.share({ message: buildReport(collectDiagnostics(online, permissions.data)) })
          }
        />
        <Text variant="caption" tone="subtle" align="center">
          Presence no envía este informe por su cuenta: solo lo compartes tú, si quieres.
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  lead: { marginBottom: spacing.xs },
  permRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 48,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  actions: { gap: spacing.sm, marginTop: spacing.sm },
});
