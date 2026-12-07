import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { Alert, Linking, Platform, Share, StyleSheet, Text as RNText, View } from 'react-native';

import { fetchNtfyTopic, rotateNtfyTopic } from '@/features/chat/api';
import { NTFY_APPS, NTFY_SERVER, sendTestNotification } from '@/features/notifications/ntfy';
import { toUserMessage } from '@/lib/errors';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorText,
  ListRow,
  Loading,
  Screen,
  Section,
  Text,
} from '@/ui/components';
import { spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

const TOPIC_KEY = ['ntfy-topic'] as const;

export default function NotificationsGuide() {
  const theme = useTheme();
  const queryClient = useQueryClient();
  const topic = useQuery({ queryKey: TOPIC_KEY, queryFn: fetchNtfyTopic });
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (topic.isPending) return <Loading />;
  const tp = topic.data;

  async function onTest() {
    if (!tp) return;
    setBusy(true);
    setError(null);
    try {
      await sendTestNotification(tp);
      setInfo('Enviado. Si no llega en unos segundos, revisa los pasos 2 y 3.');
    } catch (e) {
      setError(toUserMessage(e));
    } finally {
      setBusy(false);
    }
  }

  function onRotate() {
    Alert.alert(
      'Cambiar mi tema',
      'Úsalo si crees que alguien más conoce tu tema. Después tendrás que suscribirte al nuevo en ntfy.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Cambiar',
          onPress: async () => {
            try {
              await rotateNtfyTopic();
              await queryClient.invalidateQueries({ queryKey: TOPIC_KEY });
              setInfo('Tema cambiado. Suscríbete al nuevo en ntfy y borra el anterior.');
            } catch (e) {
              setError(toUserMessage(e));
            }
          },
        },
      ],
    );
  }

  const store = Platform.OS === 'ios' ? [NTFY_APPS.ios] : [NTFY_APPS.android, NTFY_APPS.fdroid];

  return (
    <Screen>
      <EmptyState
        icon="notifications"
        title="Avisos de mensajes"
        body="Sin cuenta de pago de Apple no hay notificaciones push propias, así que los avisos llegan por la app gratuita ntfy. Haz esto una sola vez."
      />

      <Step n={1} title="Instala ntfy">
        {store.map((s) => (
          <Button
            key={s.url}
            label={s.label}
            icon="download-outline"
            size="md"
            variant="secondary"
            onPress={() => Linking.openURL(s.url)}
          />
        ))}
      </Step>

      <Step n={2} title="Suscríbete a tu tema privado">
        <Text tone="muted">
          En ntfy toca “+”, deja el servidor {NTFY_SERVER.replace('https://', '')} y pega este tema.
          Es tu contraseña de avisos: no lo compartas.
        </Text>
        <RNText
          selectable
          style={[
            styles.topic,
            { backgroundColor: theme.colors.surfaceAlt, color: theme.colors.text },
          ]}
          accessibilityLabel={`Tu tema: ${tp ?? 'no disponible'}`}
        >
          {tp ?? 'No disponible'}
        </RNText>
        {tp ? (
          <Button
            label="Copiar o compartir el tema"
            icon="copy-outline"
            size="md"
            variant="secondary"
            onPress={() => Share.share({ message: tp })}
          />
        ) : null}
      </Step>

      <Step n={3} title="Permite las notificaciones de ntfy">
        <Text tone="muted">Cuando ntfy lo pida, toca “Permitir”.</Text>
      </Step>

      <Step n={4} title="Prueba">
        <Button
          label="Enviarme un aviso de prueba"
          icon="paper-plane-outline"
          size="md"
          onPress={onTest}
          loading={busy}
          disabled={!tp}
        />
        {info ? <Badge tone="ok" icon="checkmark-circle" label={info} /> : null}
      </Step>
      <ErrorText>{error}</ErrorText>

      <Section
        title="Privacidad"
        footer="El aviso dice solo “Nuevo mensaje de Nombre”, nunca el texto. El servidor de ntfy.sh ve ese aviso y lo guarda unas horas."
      >
        <ListRow title="Cambiar mi tema" icon="refresh-outline" onPress={onRotate} />
      </Section>
    </Screen>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  const theme = useTheme();
  return (
    <Card>
      <View style={styles.stepHead}>
        <View style={[styles.stepNum, { backgroundColor: theme.colors.primary }]}>
          <Text variant="label" color={theme.colors.onPrimary}>
            {n}
          </Text>
        </View>
        <Text variant="subheading" style={styles.flex}>
          {title}
        </Text>
      </View>
      {children}
    </Card>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  stepHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  stepNum: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topic: {
    fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }),
    fontSize: 15,
    padding: spacing.md,
    borderRadius: 12,
  },
});
