import { onlineManager, useQueryClient } from '@tanstack/react-query';
import { Stack, router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import {
  Platform,
  Pressable,
  Text as RNText,
  Share,
  StyleSheet,
  Switch,
  TextInput,
  View,
} from 'react-native';

import { collectDiagnostics } from '@/features/about/collect';
import {
  buildProblemReport,
  buildReport,
  REPORT_CATEGORIES,
  REPORT_FREQUENCIES,
  REPORT_PROMPTS,
  type ReportCategory,
  type ReportFrequency,
} from '@/features/about/diagnostics';
import { createTicket, supportKeys } from '@/features/support/api';
import {
  deviceFromDiagnostics,
  responsePromise,
  supportErrorMessage,
} from '@/features/support/model';
import { toUserMessage } from '@/lib/errors';
import { readSnapshot } from '@/permissions/system';
import { Button, ErrorText, Icon, Screen, Text, type IconName } from '@/ui/components';
import { TicketProgress } from '@/features/support/Progress';
import { Tile } from '@/ui/depth';
import { Glow, Ripples } from '@/ui/Halo';
import { haptics } from '@/ui/haptics';
import { HeaderArt, IdentityHeader, useIdentityHeaderOptions } from '@/ui/IdentityHeader';
import { fontFamily, radius, spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

const MIN = 10;
const MAX = 1000;

async function diagnosticsInfo() {
  // Same summary as Diagnóstico: no coordinates, messages, names or codes.
  const snapshot = await readSnapshot().catch(() => undefined);
  return collectDiagnostics(onlineManager.isOnline(), snapshot);
}

async function diagnosticsText(): Promise<string> {
  return buildReport(await diagnosticsInfo());
}

function locale(): string | null {
  try {
    return Intl.DateTimeFormat().resolvedOptions().locale ?? null;
  } catch {
    return null;
  }
}

export default function Report() {
  const t = useTheme();
  const headerOptions = useIdentityHeaderOptions();
  const [category, setCategory] = useState<ReportCategory | null>(null);
  const [text, setText] = useState('');
  const [frequency, setFrequency] = useState<ReportFrequency | null>(null);
  const [attach, setAttach] = useState(true);
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<{ number: number } | null>(null);
  const queryClient = useQueryClient();
  const idea = category === 'idea';
  const length = text.trim().length;
  const missing = !category
    ? 'Elige de qué se trata.'
    : length < MIN
      ? 'Escribe al menos una frase.'
      : null;

  async function togglePreview() {
    haptics.tap();
    setPreview(preview ? null : await diagnosticsText());
  }

  async function send() {
    if (!category || missing) return;
    setBusy(true);
    setError(null);
    try {
      const device =
        attach && !idea ? deviceFromDiagnostics(await diagnosticsInfo(), locale()) : {};
      const ticket = await createTicket({
        category,
        message: text,
        frequency: idea ? null : frequency,
        device,
      });
      haptics.success();
      void queryClient.invalidateQueries({ queryKey: supportKeys.mine });
      setSent({ number: ticket.number });
    } catch (e) {
      setError(supportErrorMessage(e) ?? toUserMessage(e));
    } finally {
      setBusy(false);
    }
  }

  /** Without internet or if sending fails: the same text, by any app the person picks. */
  async function share() {
    if (!category || missing) return;
    const diagnostics = attach && !idea ? await diagnosticsText() : null;
    const result = await Share.share({
      message: buildProblemReport(category, text, diagnostics, frequency),
    });
    if (result.action === Share.sharedAction) {
      haptics.success();
      router.back();
    }
  }

  if (sent && category) {
    return (
      <Screen>
        <Stack.Screen options={{ title: '', ...headerOptions }} />
        <View style={styles.hero}>
          <Ripples size={210} color={t.colors.ok} count={3} duration={3400} maxOpacity={0.45} />
          <Glow size={150} color={t.colors.ok} strength={0.9} />
          <View style={[styles.doneIcon, { backgroundColor: t.colors.ok }]}>
            <Icon name="checkmark" size={40} color={t.colors.onPrimary} />
          </View>
        </View>
        <View style={styles.doneHead}>
          <Text variant="display" align="center" accessibilityRole="header">
            Consulta enviada
          </Text>
          <View style={[styles.number, { backgroundColor: t.colors.primarySoft }]}>
            <Text variant="bodyStrong" tone="primary">
              {`#${sent.number}`}
            </Text>
          </View>
        </View>
        <Tile flat style={styles.doneCard}>
          <TicketProgress status="open" />
          <View style={[styles.divider, { backgroundColor: t.colors.divider }]} />
          <DoneRow icon="time-outline" text={`${responsePromise(category)}.`} />
          <DoneRow icon="mail-outline" text="Te avisamos por correo." />
          <DoneRow icon="file-tray-outline" text="La verás en Mis consultas." />
        </Tile>
        <View style={styles.doneActions}>
          <Button
            label="Ver mis consultas"
            icon="file-tray-full-outline"
            pill
            onPress={() => router.replace('/settings/support')}
          />
          <Button label="Listo" variant="ghost" onPress={() => router.back()} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: '', ...headerOptions }} />
      <IdentityHeader
        art={<HeaderArt name="headerReport" />}
        bleed={spacing.lg}
        style={styles.header}
      >
        <View style={styles.heroText}>
          <Text variant="title" accessibilityRole="header">
            Cuéntanos
          </Text>
          <Text tone="muted">Problema o idea.</Text>
        </View>
      </IdentityHeader>

      <Step n={1} title="¿De qué se trata?" done={!!category}>
        <View style={styles.grid} accessibilityRole="radiogroup">
          {REPORT_CATEGORIES.map((c) => {
            const on = c.id === category;
            return (
              <Pressable
                key={c.id}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                accessibilityLabel={c.label}
                onPress={() => {
                  haptics.tap();
                  setCategory(c.id);
                }}
                style={({ pressed }) => [
                  styles.tile,
                  on
                    ? { backgroundColor: t.colors.primarySoft, borderColor: t.colors.primary }
                    : { backgroundColor: t.colors.surfaceAlt, borderColor: 'transparent' },
                  pressed && styles.pressed,
                ]}
              >
                <View
                  style={[
                    styles.tileIcon,
                    { backgroundColor: on ? t.colors.primary : t.colors.surface },
                  ]}
                >
                  <Icon
                    name={c.icon as IconName}
                    size={20}
                    color={on ? t.colors.onPrimary : t.colors.primary}
                  />
                </View>
                <Text variant="label" tone={on ? 'primary' : undefined} numberOfLines={1}>
                  {c.short}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </Step>

      <Step n={2} title={idea ? 'Tu idea' : '¿Qué pasó?'} done={length >= MIN}>
        <View
          style={[
            styles.area,
            { backgroundColor: t.colors.surfaceAlt, borderColor: t.colors.border },
          ]}
        >
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder={REPORT_PROMPTS[category ?? 'other']}
            placeholderTextColor={t.colors.subtle}
            selectionColor={t.colors.primary}
            accessibilityLabel={idea ? 'Tu idea' : 'Qué pasó'}
            multiline
            maxLength={MAX}
            textAlignVertical="top"
            style={[styles.input, { color: t.colors.text }]}
          />
          <Text
            variant="caption"
            tone={length > 0 && length < MIN ? 'primary' : 'subtle'}
            style={styles.counter}
          >
            {length < MIN && length > 0 ? `Faltan ${MIN - length}` : `${text.length}/${MAX}`}
          </Text>
        </View>
        {idea ? null : (
          <View style={styles.freq}>
            <Text variant="caption" tone="muted">
              ¿Cada cuánto pasa?
            </Text>
            <View style={styles.freqRow} accessibilityRole="radiogroup">
              {REPORT_FREQUENCIES.map((f) => {
                const on = f.id === frequency;
                return (
                  <Pressable
                    key={f.id}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: on }}
                    onPress={() => {
                      haptics.tap();
                      setFrequency(on ? null : f.id);
                    }}
                    style={({ pressed }) => [
                      styles.freqChip,
                      on
                        ? { backgroundColor: t.colors.primary, borderColor: t.colors.primary }
                        : { backgroundColor: t.colors.surface, borderColor: t.colors.border },
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text variant="label" color={on ? t.colors.onPrimary : t.colors.text}>
                      {f.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}
      </Step>

      {idea ? null : (
        <Step n={3} title="Datos técnicos" done={false} optional>
          <View style={styles.attachRow}>
            <View style={[styles.attachIcon, { backgroundColor: t.colors.primarySoft }]}>
              <Icon name="pulse" size={18} color={t.colors.primary} />
            </View>
            <View style={styles.flex}>
              <Text variant="label">Adjuntar diagnóstico</Text>
              <Text variant="caption" tone="muted">
                Versión, sistema y permisos.
              </Text>
            </View>
            <Switch
              value={attach}
              onValueChange={(v) => {
                haptics.tap();
                setAttach(v);
              }}
              trackColor={{ true: t.colors.primary, false: t.colors.border }}
              thumbColor="#FFFFFF"
              accessibilityLabel="Adjuntar diagnóstico"
            />
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: !!preview }}
            onPress={() => void togglePreview()}
            hitSlop={6}
            style={styles.previewToggle}
          >
            <Icon name="eye-outline" size={16} color={t.colors.primary} />
            <Text variant="label" tone="primary">
              {preview ? 'Ocultar lo que se envía' : 'Ver lo que se envía'}
            </Text>
          </Pressable>
          {preview ? (
            <View style={[styles.preview, { backgroundColor: t.colors.surfaceAlt }]}>
              <RNText selectable style={[styles.code, { color: t.colors.muted }]}>
                {preview}
              </RNText>
            </View>
          ) : null}
          <View style={styles.never}>
            <Icon name="shield-checkmark" size={14} color={t.colors.ok} />
            <Text variant="caption" tone="muted" style={styles.flex}>
              Sin ubicación, mensajes ni nombres.
            </Text>
          </View>
        </Step>
      )}

      <View
        style={[
          styles.note,
          { backgroundColor: t.colors.primarySoft, borderColor: t.colors.border },
        ]}
      >
        <Icon name="time-outline" size={18} color={t.colors.primary} />
        <Text variant="caption" tone="muted" style={styles.flex}>
          {category ? `${responsePromise(category)}.` : 'Llega al equipo de Presence.'}
        </Text>
      </View>

      <View style={styles.cta}>
        {error ? <ErrorText>{error}</ErrorText> : null}
        <Button
          label={idea ? 'Enviar idea' : 'Enviar a soporte'}
          icon="paper-plane-outline"
          pill
          disabled={!!missing}
          loading={busy}
          onPress={() => void send()}
        />
        {error ? (
          <Button
            label="Compartir por otra app"
            icon="share-outline"
            variant="ghost"
            disabled={!!missing}
            onPress={() => void share()}
          />
        ) : null}
        <Text variant="caption" tone="subtle" align="center">
          {missing ?? 'Gracias por ayudarnos a mejorar.'}
        </Text>
      </View>
    </Screen>
  );
}

/** A numbered card; the badge turns into a check once the step is answered. */
function DoneRow({ icon, text }: { icon: IconName; text: string }) {
  const t = useTheme();
  return (
    <View style={styles.doneRow}>
      <Icon name={icon} size={18} color={t.colors.primary} />
      <Text tone="muted" style={styles.doneText}>
        {text}
      </Text>
    </View>
  );
}

function Step({
  n,
  title,
  done,
  optional,
  children,
}: {
  n: number;
  title: string;
  done: boolean;
  optional?: boolean;
  children: ReactNode;
}) {
  const t = useTheme();
  return (
    <Tile flat style={[styles.step]}>
      <View style={styles.stepHead}>
        <View
          style={[
            styles.badge,
            done
              ? { backgroundColor: t.colors.primary }
              : { backgroundColor: t.colors.primarySoft },
          ]}
        >
          {done ? (
            <Icon name="checkmark" size={14} color={t.colors.onPrimary} />
          ) : (
            <Text variant="label" tone="primary">
              {String(n)}
            </Text>
          )}
        </View>
        <Text variant="subheading" style={styles.flex} accessibilityRole="header">
          {title}
        </Text>
        {optional ? (
          <Text variant="caption" tone="subtle">
            Opcional
          </Text>
        ) : null}
      </View>
      {children}
    </Tile>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  hero: {
    height: 210,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.md,
  },
  doneIcon: {
    width: 84,
    height: 84,
    borderRadius: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneHead: { alignItems: 'center', gap: spacing.sm },
  number: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.pill,
  },
  doneCard: { padding: spacing.md, gap: spacing.md, borderRadius: radius.xl },
  divider: { height: StyleSheet.hairlineWidth },
  doneRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm + 2 },
  doneText: { flex: 1 },
  doneActions: { alignSelf: 'stretch', gap: spacing.xs, marginTop: spacing.sm },
  pressed: { opacity: 0.8, transform: [{ scale: 0.98 }] },
  header: { marginTop: -spacing.lg },
  heroText: { gap: spacing.xs, maxWidth: '58%' },
  step: {
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.xl,
    borderWidth: StyleSheet.hairlineWidth,
  },
  stepHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  badge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  tile: {
    flexBasis: '30%',
    flexGrow: 1,
    alignItems: 'center',
    gap: spacing.xs + 2,
    paddingVertical: spacing.md - 2,
    borderRadius: radius.lg,
    borderWidth: 1.5,
  },
  tileIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  area: {
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xs,
  },
  input: {
    minHeight: 120,
    fontFamily: fontFamily.regular,
    fontSize: 16,
    lineHeight: 22,
    paddingVertical: 4,
  },
  counter: { alignSelf: 'flex-end', fontVariant: ['tabular-nums'] },
  freq: { gap: spacing.xs + 2 },
  freqRow: { flexDirection: 'row', gap: spacing.xs + 2 },
  freqChip: {
    flex: 1,
    alignItems: 'center',
    minHeight: 38,
    justifyContent: 'center',
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  attachRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  attachIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewToggle: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start' },
  preview: { borderRadius: radius.md, padding: spacing.md },
  code: {
    fontSize: 12,
    lineHeight: 17,
    fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }),
  },
  never: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  note: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
  cta: { gap: spacing.sm },
});
