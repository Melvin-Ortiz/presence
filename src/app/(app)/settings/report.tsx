import { onlineManager } from '@tanstack/react-query';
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
import { readSnapshot } from '@/permissions/system';
import { Button, Icon, Screen, Text, type IconName } from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { HeaderArt, IdentityHeader, useIdentityHeaderOptions } from '@/ui/IdentityHeader';
import { fontFamily, radius, spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

const MIN = 10;
const MAX = 1000;

async function diagnosticsText(): Promise<string> {
  // Same summary as Diagnóstico: no coordinates, messages, names or codes.
  const snapshot = await readSnapshot().catch(() => undefined);
  return buildReport(collectDiagnostics(onlineManager.isOnline(), snapshot));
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
    try {
      const diagnostics = attach && !idea ? await diagnosticsText() : null;
      const result = await Share.share({
        message: buildProblemReport(category, text, diagnostics, frequency),
      });
      if (result.action === Share.sharedAction) {
        haptics.success();
        router.back();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: '', ...headerOptions }} />
      <IdentityHeader
        art={<HeaderArt name="headerSettings" />}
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
        <Icon name="paper-plane-outline" size={18} color={t.colors.primary} />
        <Text variant="caption" tone="muted" style={styles.flex}>
          Tú eliges por dónde enviarlo. Presence no envía nada por su cuenta.
        </Text>
      </View>

      <View style={styles.cta}>
        <Button
          label={idea ? 'Compartir idea' : 'Preparar y compartir'}
          icon="share-outline"
          pill
          disabled={!!missing}
          loading={busy}
          onPress={() => void send()}
        />
        <Text variant="caption" tone="subtle" align="center">
          {missing ?? 'Gracias por ayudarnos a mejorar.'}
        </Text>
      </View>
    </Screen>
  );
}

/** A numbered card; the badge turns into a check once the step is answered. */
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
    <View
      style={[styles.step, { backgroundColor: t.colors.surface, borderColor: t.colors.border }]}
    >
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
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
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
