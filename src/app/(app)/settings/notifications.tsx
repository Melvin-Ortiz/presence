import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Alert, Linking, Platform, Share, StyleSheet, Text } from 'react-native';

import { fetchNtfyTopic, rotateNtfyTopic } from '@/features/chat/api';
import { NTFY_APPS, NTFY_SERVER, sendTestNotification } from '@/features/notifications/ntfy';
import { toUserMessage } from '@/lib/errors';
import { Body, Button, ErrorText, Loading, Screen, Title } from '@/ui/components';
import { colors, spacing } from '@/ui/theme';

const TOPIC_KEY = ['ntfy-topic'] as const;

export default function NotificationsGuide() {
  const queryClient = useQueryClient();
  const topic = useQuery({ queryKey: TOPIC_KEY, queryFn: fetchNtfyTopic });
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (topic.isPending) return <Loading />;
  const t = topic.data;

  async function onTest() {
    if (!t) return;
    setBusy(true);
    setError(null);
    try {
      await sendTestNotification(t);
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
      <Body>
        Sin cuenta de pago de Apple no hay notificaciones push propias, así que los avisos de
        mensajes llegan por la app gratuita ntfy. Haz esto una sola vez.
      </Body>

      <Title>1. Instala ntfy</Title>
      {store.map((s) => (
        <Button
          key={s.url}
          label={s.label}
          variant="secondary"
          onPress={() => Linking.openURL(s.url)}
        />
      ))}

      <Title>2. Suscríbete a tu tema privado</Title>
      <Body>
        En ntfy toca “+”, deja el servidor {NTFY_SERVER.replace('https://', '')} y pega este tema.
        Es tu contraseña de avisos: no lo compartas.
      </Body>
      <Text selectable style={styles.topic} accessibilityLabel={`Tu tema: ${t ?? 'no disponible'}`}>
        {t ?? 'No disponible'}
      </Text>
      {t ? (
        <Button
          label="Copiar o compartir el tema"
          variant="secondary"
          onPress={() => Share.share({ message: t })}
        />
      ) : null}

      <Title>3. Permite las notificaciones de ntfy</Title>
      <Body>Cuando ntfy lo pida, toca “Permitir”.</Body>

      <Title>4. Prueba</Title>
      <Button label="Enviarme un aviso de prueba" onPress={onTest} loading={busy} disabled={!t} />
      {info ? <Body muted>{info}</Body> : null}
      <ErrorText>{error}</ErrorText>

      <Body muted>
        Privacidad: el aviso dice solo “Nuevo mensaje de Nombre”, nunca el texto. El servidor de
        ntfy.sh ve ese aviso y lo guarda unas horas.
      </Body>
      <Button label="Cambiar mi tema" variant="secondary" onPress={onRotate} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  topic: {
    fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }),
    fontSize: 15,
    padding: spacing.md,
    borderRadius: 12,
    backgroundColor: colors.surface,
    color: colors.text,
  },
});
