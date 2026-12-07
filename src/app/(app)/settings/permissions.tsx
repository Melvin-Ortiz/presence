import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { SummaryRow } from '@/features/onboarding/components';
import { PERMISSION_ICONS, summaryStatus, type SummaryTone } from '@/features/onboarding/flow';
import { ManufacturerSteps } from '@/features/permissions/components';
import { toUserMessage } from '@/lib/errors';
import { queryKeys } from '@/lib/query';
import { permissionsFor, type PermissionEntry } from '@/permissions/catalog';
import type { Snapshot } from '@/permissions/status';
import { currentPlatform, fixPermission } from '@/permissions/system';
import { usePermissions } from '@/permissions/use-permissions';
import {
  Badge,
  Button,
  Divider,
  ErrorText,
  Icon,
  Loading,
  Screen,
  Section,
  Text,
  type IconName,
} from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { radius, spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

const REQUIREMENT_LABEL = {
  required: 'Obligatorio',
  recommended: 'Recomendado',
  optional: 'Opcional',
} as const;

function statusOf(entry: PermissionEntry, snapshot: Snapshot) {
  return summaryStatus(
    entry.id,
    snapshot[entry.id],
    snapshot.location_foreground,
    entry.requirement === 'required',
  );
}

export default function PermissionStatus() {
  const t = useTheme();
  const permissions = usePermissions();
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const [fixing, setFixing] = useState<string | null>(null);

  if (permissions.isPending) return <Loading />;
  const snapshot = permissions.data ?? {};
  const list = permissionsFor(currentPlatform);
  const missing = list.filter((p) => snapshot[p.id] !== 'granted');
  const ready = list.filter((p) => snapshot[p.id] === 'granted');
  const blocking = missing.some((p) => p.requirement === 'required');

  async function onFix(entry: PermissionEntry) {
    setError(null);
    setFixing(entry.id);
    try {
      await fixPermission(entry.id, snapshot);
    } catch (e) {
      setError(toUserMessage(e));
    } finally {
      setFixing(null);
      // Dialogs return here directly; Settings returns through the foreground re-check too.
      await queryClient.invalidateQueries({ queryKey: queryKeys.permissions });
    }
  }

  const tone: SummaryTone = missing.length === 0 ? 'ok' : blocking ? 'danger' : 'warn';
  const [fg, bg] =
    tone === 'ok'
      ? [t.colors.ok, t.colors.okSoft]
      : tone === 'danger'
        ? [t.colors.danger, t.colors.dangerSoft]
        : [t.colors.warn, t.colors.warnSoft];

  return (
    <Screen>
      <View
        style={[styles.hero, { backgroundColor: t.colors.surface, borderColor: t.colors.border }]}
        accessible
        accessibilityLabel={`${ready.length} de ${list.length} permisos activados`}
      >
        <View style={styles.heroHead}>
          <View style={[styles.heroIcon, { backgroundColor: bg }]}>
            <Icon
              name={
                tone === 'ok'
                  ? 'shield-checkmark'
                  : tone === 'danger'
                    ? 'alert-circle'
                    : 'shield-half'
              }
              size={26}
              color={fg}
            />
          </View>
          <View style={styles.flex}>
            <Text variant="subheading">
              {tone === 'ok'
                ? 'Todo en orden'
                : blocking
                  ? 'Tu ubicación no se está compartiendo bien'
                  : missing.length === 1
                    ? 'Falta 1 ajuste recomendado'
                    : `Faltan ${missing.length} ajustes recomendados`}
            </Text>
            <Text variant="caption" tone="muted">
              {`${ready.length} de ${list.length} activados · se revisan cada vez que vuelves a Presence`}
            </Text>
          </View>
        </View>
        <View style={styles.segments}>
          {list.map((p) => {
            const s = statusOf(p, snapshot);
            const c =
              s.tone === 'ok' ? t.colors.ok : s.tone === 'danger' ? t.colors.danger : t.colors.warn;
            return <View key={p.id} style={[styles.segment, { backgroundColor: c }]} />;
          })}
        </View>
      </View>

      {permissions.error ? <ErrorText>{toUserMessage(permissions.error)}</ErrorText> : null}
      <ErrorText>{error}</ErrorText>

      {missing.length > 0 ? (
        <View style={styles.group}>
          <Text variant="overline" tone="subtle">
            Necesita tu atención
          </Text>
          {missing.map((entry) => (
            <MissingCard
              key={entry.id}
              entry={entry}
              snapshot={snapshot}
              busy={fixing === entry.id}
              onFix={() => void onFix(entry)}
            />
          ))}
        </View>
      ) : null}

      {ready.length > 0 ? (
        <Section title="Activados">
          <View style={styles.readyList}>
            {ready.map((entry, i) => (
              <View key={entry.id}>
                {i > 0 ? <Divider inset={48} /> : null}
                <SummaryRow
                  icon={PERMISSION_ICONS[entry.id] as IconName}
                  title={entry.label}
                  status={statusOf(entry, snapshot)}
                  busy={false}
                  onFix={() => undefined}
                />
              </View>
            ))}
          </View>
        </Section>
      ) : null}

      {/* Manufacturer steps cannot be detected from code: always offer them on Android. */}
      {currentPlatform === 'android' && snapshot.battery === 'granted' ? (
        <Section title="Si Presence se detiene sola">
          <View style={styles.manufacturer}>
            <ManufacturerSteps />
          </View>
        </Section>
      ) : null}
    </Screen>
  );
}

function MissingCard({
  entry,
  snapshot,
  busy,
  onFix,
}: {
  entry: PermissionEntry;
  snapshot: Snapshot;
  busy: boolean;
  onFix: () => void;
}) {
  const t = useTheme();
  const status = statusOf(entry, snapshot);
  const how = entry.how?.[currentPlatform];
  const fg = status.tone === 'danger' ? t.colors.danger : t.colors.warn;
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: t.colors.surface, borderColor: t.colors.border, borderLeftColor: fg },
      ]}
    >
      <View style={styles.cardHead}>
        <View style={[styles.cardIcon, { backgroundColor: t.colors.primarySoft }]}>
          <Icon name={PERMISSION_ICONS[entry.id] as IconName} size={20} color={t.colors.primary} />
        </View>
        <View style={styles.flex}>
          <Text variant="bodyStrong">{entry.title}</Text>
          <View style={styles.tags}>
            <Badge
              label={status.label}
              tone={status.tone === 'danger' ? 'danger' : 'warn'}
              icon="alert-circle"
            />
            <Text variant="caption" tone="subtle">
              {REQUIREMENT_LABEL[entry.requirement]}
            </Text>
          </View>
        </View>
      </View>
      <Text tone="muted">{entry.ifDenied}</Text>
      {how ? (
        <View style={[styles.how, { backgroundColor: t.colors.surfaceAlt }]}>
          <Icon name="hand-left-outline" size={16} color={t.colors.primary} />
          <Text variant="caption" style={styles.flex}>
            {how}
          </Text>
        </View>
      ) : null}
      {entry.id === 'battery' ? <ManufacturerSteps /> : null}
      <Button
        label={status.action === 'settings' ? 'Abrir Ajustes del teléfono' : 'Activar'}
        icon={status.action === 'settings' ? 'open-outline' : 'checkmark-circle-outline'}
        size="md"
        loading={busy}
        onPress={() => {
          haptics.tap();
          onFix();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  hero: {
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.xl,
    borderWidth: StyleSheet.hairlineWidth,
  },
  heroHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm + 4 },
  heroIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segments: { flexDirection: 'row', gap: 4 },
  segment: { flex: 1, height: 6, borderRadius: 3 },
  group: { gap: spacing.sm + 4 },
  card: {
    gap: spacing.sm + 4,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderLeftWidth: 4,
  },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm + 4 },
  cardIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tags: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: 4 },
  how: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'center',
    padding: spacing.sm + 2,
    borderRadius: radius.md,
  },
  readyList: { paddingHorizontal: spacing.md },
  manufacturer: { padding: spacing.md },
});
