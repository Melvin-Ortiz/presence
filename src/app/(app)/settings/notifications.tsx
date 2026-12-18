import { useQuery, useQueryClient } from '@tanstack/react-query';
import * as Clipboard from 'expo-clipboard';
import { useState, type ReactNode } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import { Alert, Linking, Platform, Share, StyleSheet, Text as RNText, View } from 'react-native';

import { useUserId } from '@/features/auth/session';
import { fetchNtfyTopic, rotateNtfyTopic } from '@/features/chat/api';
import { NTFY_APPS, NTFY_SERVER, sendTestNotification } from '@/features/notifications/ntfy';
import { disablePush, enablePush, pushState, pushSupported } from '@/features/notifications/push';
import { markSetupDone } from '@/features/notifications/setup-prompt';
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
  SwitchRow,
  Text,
} from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { radius, spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

const TOPIC_KEY = ['ntfy-topic'] as const;

export default function NotificationsGuide() {
  const userId = useUserId();
  const theme = useTheme();
  const queryClient = useQueryClient();
  const topic = useQuery({ queryKey: TOPIC_KEY, queryFn: fetchNtfyTopic });
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  // With direct alerts (Android) ntfy is optional and stays folded away until asked for.
  const optional = pushSupported();
  const [showNtfy, setShowNtfy] = useState(false);

  if (topic.isPending) return <Loading />;
  const tp = topic.data;

  async function onTest() {
    if (!tp) return;
    setBusy(true);
    setError(null);
    try {
      await sendTestNotification(tp);
      // They went through the guide: stop offering it.
      markSetupDone(userId);
      setInfo('Enviado. Si no llega en unos segundos, revisa los pasos 2 y 3.');
    } catch (e) {
      setError(toUserMessage(e));
    } finally {
      setBusy(false);
    }
  }

  async function onCopy() {
    if (!tp) return;
    await Clipboard.setStringAsync(tp);
    haptics.success();
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  /** ntfy for Android opens its subscribe dialog for ntfy://host/topic links. */
  async function onSubscribe() {
    if (!tp) return;
    setError(null);
    try {
      await Linking.openURL(`ntfy://${NTFY_SERVER.replace('https://', '')}/${tp}`);
    } catch {
      setError('No se pudo abrir ntfy. Instálalo (paso 1) o pega el tema.');
    }
  }

  function onRotate() {
    Alert.alert(
      'Cambiar mi tema',
      'Si alguien más conoce tu tema. Luego suscríbete al nuevo en ntfy.',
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
        illustration="ntfyGuide"
        title="Avisos de mensajes"
        body={
          optional
            ? 'Los avisos llegan directo a tu teléfono. ntfy es opcional.'
            : 'Los avisos llegan por la app gratuita ntfy. Configúralo una vez.'
        }
      />

      <DirectPush userId={userId} />

      {optional && !showNtfy ? (
        <Section footer="Una app gratuita aparte. No hace falta para recibir avisos.">
          <ListRow
            title="Usar también ntfy (opcional)"
            icon="open-outline"
            onPress={() => setShowNtfy(true)}
          />
        </Section>
      ) : (
        <>
          <Step n={1} title="Instala ntfy" body="Es gratis y no pide cuenta.">
            <View style={styles.stores}>
              {store.map((s) => (
                <View key={s.url}>
                  <Button
                    label={s.label}
                    icon={
                      s === NTFY_APPS.ios
                        ? 'logo-apple-appstore'
                        : s === NTFY_APPS.android
                          ? 'logo-google-playstore'
                          : 'download-outline'
                    }
                    size="md"
                    variant="secondary"
                    onPress={() => Linking.openURL(s.url)}
                  />
                </View>
              ))}
            </View>
          </Step>

          <Step
            n={2}
            title="Suscríbete a tu tema privado"
            body={`${Platform.OS === 'android' ? 'Toca «Suscribirme» o, en ntfy, toca' : 'En ntfy toca'} «+» y pega este tema privado.`}
          >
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
            {tp && Platform.OS === 'android' ? (
              <Button
                label="Suscribirme en ntfy"
                icon="open-outline"
                size="md"
                onPress={onSubscribe}
              />
            ) : null}
            {tp ? (
              <View style={styles.row}>
                <View style={styles.flex}>
                  <Button
                    label={copied ? 'Copiado' : 'Copiar'}
                    icon={copied ? 'checkmark' : 'copy-outline'}
                    size="md"
                    variant="secondary"
                    onPress={onCopy}
                  />
                </View>
                <View style={styles.flex}>
                  <Button
                    label="Compartir"
                    icon="share-outline"
                    size="md"
                    variant="secondary"
                    onPress={() => Share.share({ message: tp })}
                  />
                </View>
              </View>
            ) : null}
          </Step>

          <Step n={3} title="Permite avisos en ntfy" body="Toca «Permitir»." />

          <Step n={4} title="Prueba" body="Llega en unos segundos." last>
            <Button
              label="Enviar prueba"
              icon="paper-plane-outline"
              size="md"
              onPress={onTest}
              loading={busy}
              disabled={!tp}
            />
            {info ? <Badge tone="ok" icon="checkmark-circle" label={info} /> : null}
          </Step>
          <ErrorText>{error}</ErrorText>
        </>
      )}

      <Section
        title="Privacidad"
        footer="El aviso solo dice «Nuevo mensaje de Nombre», nunca el texto."
      >
        <ListRow title="Cambiar mi tema" icon="refresh-outline" onPress={onRotate} />
      </Section>
    </Screen>
  );
}

/**
 * Android only, and only in builds with Firebase: alerts arrive straight to the phone, with no
 * second app. ntfy below stays as the fallback and for iPhone.
 */
function DirectPush({ userId }: { userId: string }) {
  const queryClient = useQueryClient();
  const key = ['push-state', userId] as const;
  const state = useQuery({
    queryKey: key,
    queryFn: () => pushState(userId),
    enabled: pushSupported(),
  });
  const [busy, setBusy] = useState(false);
  if (!pushSupported() || state.data === undefined || state.data === 'unavailable') return null;

  async function onChange(next: boolean) {
    setBusy(true);
    try {
      if (next) {
        const result = await enablePush(userId);
        if (result === 'blocked') {
          Alert.alert(
            'Avisos bloqueados',
            'Permite las notificaciones de Presence en los ajustes del teléfono.',
            [
              { text: 'Ahora no', style: 'cancel' },
              { text: 'Abrir ajustes', onPress: () => void Linking.openSettings() },
            ],
          );
        }
      } else {
        await disablePush(userId);
      }
    } finally {
      await queryClient.invalidateQueries({ queryKey: key });
      setBusy(false);
    }
  }

  const on = state.data === 'on';
  return (
    <Section title="Avisos directos" footer="Llegan sin instalar otra app.">
      <SwitchRow
        icon="notifications-outline"
        title="Avisos en este teléfono"
        subtitle={
          state.data === 'blocked' ? 'Bloqueados por el sistema' : on ? 'Activados' : 'Apagados'
        }
        value={on}
        onValueChange={(v) => void onChange(v)}
        disabled={busy}
      />
    </Section>
  );
}

/** One step of the guide: a numbered badge on a rail that joins the steps, then a card. */
function Step({
  n,
  title,
  body,
  last,
  children,
}: {
  n: number;
  title: string;
  body?: string;
  last?: boolean;
  children?: ReactNode;
}) {
  const theme = useTheme();
  return (
    <View style={styles.step}>
      <View style={styles.rail}>
        <LinearGradient
          colors={theme.colors.gradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.stepNum}
        >
          <Text variant="label" color="#FFFFFF">
            {n}
          </Text>
        </LinearGradient>
        {last ? null : <View style={[styles.line, { backgroundColor: theme.colors.border }]} />}
      </View>
      <View style={styles.flex}>
        <Card>
          <Text variant="subheading" accessibilityRole="header">
            {title}
          </Text>
          {body ? <Text tone="muted">{body}</Text> : null}
          {children}
        </Card>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', gap: spacing.sm },
  stores: { gap: spacing.sm },
  step: { flexDirection: 'row', gap: spacing.sm + 2 },
  rail: { alignItems: 'center', paddingTop: spacing.md },
  line: { width: 2, flex: 1, marginTop: 4, marginBottom: -spacing.md, borderRadius: 1 },
  stepNum: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topic: {
    fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }),
    fontSize: 15,
    padding: spacing.md,
    borderRadius: radius.md,
  },
});
