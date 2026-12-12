import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Redirect, Stack } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { issueDetail } from '@/features/admin/errorGuide';

import {
  amIAdmin,
  fetchMetrics,
  metricsKeys,
  setFlag,
  setIssueState,
  type Issue,
  type Metrics,
} from '@/features/metrics/api';
import {
  duration,
  eventLabel,
  FUNNEL_LABELS,
  funnelRates,
  percent,
  stickiness,
} from '@/features/metrics/model';
import { RowDivider, SettingsCard, SettingsSection } from '@/features/settings/components';
import { toUserMessage } from '@/lib/errors';
import {
  ErrorState,
  ErrorText,
  ListRow,
  Loading,
  Screen,
  Segmented,
  Skeleton,
  SwitchRow,
  Text,
} from '@/ui/components';
import { radius, spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

const RANGES = [
  { value: '7', label: '7 días' },
  { value: '30', label: '30 días' },
  { value: '90', label: '90 días' },
] as const;
type RangeKey = (typeof RANGES)[number]['value'];
type Range = number;

const shortDay = (iso: string) =>
  new Date(iso).toLocaleDateString('es', { day: 'numeric', month: 'short' });

/** Internal dashboard (docs/PLAN-DE-EVENTOS.md, "Cómo leer el panel"). Admins only. */
export default function MetricsScreen() {
  const admin = useQuery({ queryKey: metricsKeys.admin, queryFn: amIAdmin });
  const [rangeKey, setRangeKey] = useState<RangeKey>('30');
  const range = Number(rangeKey);
  const metrics = useQuery({
    queryKey: metricsKeys.metrics(range),
    queryFn: () => fetchMetrics(range),
    enabled: admin.data === true,
  });

  if (admin.isPending) return <Loading />;
  if (!admin.data) return <Redirect href="/settings" />;

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Métricas' }} />
      <Segmented label="Periodo" value={rangeKey} onChange={setRangeKey} options={RANGES} />
      {metrics.isPending ? (
        <Skeleton width="100%" height={240} rounded={16} />
      ) : metrics.error && !metrics.data ? (
        <ErrorState error={metrics.error} onRetry={() => metrics.refetch()} />
      ) : (
        <Dashboard m={metrics.data} range={range} />
      )}
    </Screen>
  );
}

function Dashboard({ m, range }: { m: Metrics; range: Range }) {
  const stick = stickiness(m.totals.dau, m.totals.mau);
  return (
    <>
      <View style={styles.kpis}>
        <Kpi label="Activos hoy" value={m.totals.dau} />
        <Kpi label="Activos 30 d" value={m.totals.mau} />
        <Kpi label="Cuentas" value={m.totals.users} />
        <Kpi label="Nuevas 7 d" value={m.totals.new_7d} />
        <Kpi label="DAU/MAU" value={percent(stick)} />
        <Kpi label="Círculos" value={m.totals.circles} />
      </View>

      <SettingsSection title="Activos por día" icon="pulse-outline">
        <SettingsCard>
          <Bars data={m.daily.map((d) => ({ label: d.day, value: d.dau }))} />
        </SettingsCard>
      </SettingsSection>

      <SettingsSection title="Retención" icon="repeat-outline">
        <SettingsCard>
          <View style={styles.kpisInline}>
            <Kpi label="Día 1" value={percent(m.retention.d1)} flat />
            <Kpi label="Día 7" value={percent(m.retention.d7)} flat />
            <Kpi label="Día 30" value={percent(m.retention.d30)} flat />
          </View>
        </SettingsCard>
      </SettingsSection>

      <SettingsSection title={`Activación (${range} días)`} icon="funnel-outline">
        <SettingsCard>
          {funnelRates(m.funnel).map((f, i) => (
            <View key={f.step}>
              {i > 0 ? <RowDivider /> : null}
              <Meter label={FUNNEL_LABELS[f.step]} value={f.users} rate={f.rate} />
            </View>
          ))}
        </SettingsCard>
      </SettingsSection>

      <SettingsSection title="Funciones más usadas" icon="apps-outline">
        <SettingsCard>
          {m.features.length === 0 ? (
            <Empty text="Sin datos todavía." />
          ) : (
            m.features.slice(0, 10).map((f, i) => (
              <View key={f.name}>
                {i > 0 ? <RowDivider /> : null}
                <ListRow
                  title={eventLabel(f.name)}
                  subtitle={`${f.events.toLocaleString('es')} veces`}
                  chevron={false}
                  right={<Text variant="bodyStrong">{f.users.toLocaleString('es')}</Text>}
                />
              </View>
            ))
          )}
        </SettingsCard>
      </SettingsSection>

      <SettingsSection title="Velocidad" icon="speedometer-outline">
        <SettingsCard>
          {m.performance.length === 0 ? (
            <Empty text="Faltan muestras." />
          ) : (
            m.performance.map((p, i) => (
              <View key={p.metric}>
                {i > 0 ? <RowDivider /> : null}
                <ListRow
                  title={p.metric.replace('screen:', 'Pantalla ').replace('app_start', 'Arranque')}
                  subtitle={`p75 ${duration(p.p75)} · ${p.samples} muestras`}
                  chevron={false}
                  right={<Text variant="bodyStrong">{duration(p.p50)}</Text>}
                />
              </View>
            ))
          )}
          <RowDivider />
          <ListRow
            title="Tiempo real"
            subtitle={`${m.realtime.drops} caídas · vuelve en ${duration(m.realtime.median_down_ms)}`}
            chevron={false}
            right={<Text variant="bodyStrong">{m.realtime.people_affected}</Text>}
          />
        </SettingsCard>
      </SettingsSection>

      <SettingsSection title="Errores por versión" icon="git-branch-outline">
        <SettingsCard>
          {m.errors_by_release.length === 0 ? (
            <Empty text="Ningún error. Bien." />
          ) : (
            m.errors_by_release.map((r, i) => (
              <View key={r.version}>
                {i > 0 ? <RowDivider /> : null}
                <ListRow
                  title={r.version}
                  subtitle={`${r.people} personas · ${r.crashes} cierres`}
                  chevron={false}
                  right={<Text variant="bodyStrong">{r.errors}</Text>}
                />
              </View>
            ))
          )}
        </SettingsCard>
      </SettingsSection>

      <Issues issues={m.issues} range={range} />
      <Flags flags={m.flags} range={range} />

      <Text variant="caption" tone="subtle" align="center">
        Actualizado {new Date(m.generated_at).toLocaleTimeString('es')}
      </Text>
    </>
  );
}

function Issues({ issues, range }: { issues: Issue[]; range: Range }) {
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);

  function act(issue: Issue) {
    const run = (state: Issue['status']) =>
      setIssueState(issue.fingerprint, state)
        .then(() => queryClient.invalidateQueries({ queryKey: metricsKeys.metrics(range) }))
        .catch((e: unknown) => setError(toUserMessage(e)));
    Alert.alert(issue.name, issueDetail(issue.name, issue.message), [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Ignorar', onPress: () => void run('ignored') },
      { text: 'Resuelto', onPress: () => void run('resolved') },
    ]);
  }

  return (
    <SettingsSection title="Errores abiertos" icon="bug-outline">
      <SettingsCard>
        {issues.length === 0 ? (
          <Empty text="Nada abierto." />
        ) : (
          issues.map((issue, i) => (
            <View key={issue.fingerprint}>
              {i > 0 ? <RowDivider /> : null}
              <ListRow
                title={`${issue.name}: ${issue.message}`}
                subtitle={`${issue.events} veces · ${issue.people} personas · ${shortDay(issue.last_seen)}`}
                onPress={() => act(issue)}
              />
            </View>
          ))
        )}
      </SettingsCard>
      <ErrorText>{error}</ErrorText>
    </SettingsSection>
  );
}

function Flags({ flags, range }: { flags: Metrics['flags']; range: Range }) {
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  if (flags.length === 0) return null;
  return (
    <SettingsSection title="Flags y experimentos" icon="flag-outline">
      <SettingsCard>
        {flags.map((f, i) => (
          <View key={f.key}>
            {i > 0 ? <RowDivider /> : null}
            <SwitchRow
              title={f.key}
              subtitle={
                f.variants.length > 0
                  ? `${f.rollout} % · ${f.variants.join(' / ')}`
                  : `${f.rollout} % de las personas`
              }
              value={f.enabled}
              onValueChange={(v) =>
                void setFlag(f.key, v, f.rollout)
                  .then(() =>
                    queryClient.invalidateQueries({ queryKey: metricsKeys.metrics(range) }),
                  )
                  .catch((e: unknown) => setError(toUserMessage(e)))
              }
            />
          </View>
        ))}
      </SettingsCard>
      <ErrorText>{error}</ErrorText>
    </SettingsSection>
  );
}

function Kpi({ label, value, flat }: { label: string; value: number | string; flat?: boolean }) {
  const t = useTheme();
  return (
    <View
      style={[
        styles.kpi,
        !flat && { backgroundColor: t.colors.surface, borderColor: t.colors.border },
        flat && styles.kpiFlat,
      ]}
    >
      <Text variant="title" numberOfLines={1}>
        {typeof value === 'number' ? value.toLocaleString('es') : value}
      </Text>
      <Text variant="caption" tone="muted" numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

function Bars({ data }: { data: { label: string; value: number }[] }) {
  const t = useTheme();
  const max = Math.max(1, ...data.map((d) => d.value));
  const last = data[data.length - 1];
  return (
    <View style={styles.barsWrap}>
      <View
        style={styles.bars}
        accessible
        accessibilityLabel={`Activos por día. Hoy: ${last?.value ?? 0}. Máximo: ${max}.`}
      >
        {data.map((d) => (
          <View
            key={d.label}
            style={[
              styles.bar,
              {
                height: `${Math.max(2, (100 * d.value) / max)}%`,
                backgroundColor: d.value > 0 ? t.colors.primary : t.colors.border,
              },
            ]}
          />
        ))}
      </View>
      <View style={styles.barLabels}>
        <Text variant="caption" tone="subtle">
          {data[0] ? shortDay(data[0].label) : ''}
        </Text>
        <Text variant="caption" tone="subtle">
          Máx. {max.toLocaleString('es')}
        </Text>
        <Text variant="caption" tone="subtle">
          {last ? shortDay(last.label) : ''}
        </Text>
      </View>
    </View>
  );
}

function Meter({ label, value, rate }: { label: string; value: number; rate: number }) {
  const t = useTheme();
  return (
    <View style={styles.meter}>
      <View style={styles.meterHead}>
        <Text variant="bodyStrong" numberOfLines={1} style={styles.flex}>
          {label}
        </Text>
        <Text variant="caption" tone="muted">
          {value.toLocaleString('es')} · {rate.toLocaleString('es')} %
        </Text>
      </View>
      <View style={[styles.track, { backgroundColor: t.colors.surfaceAlt }]}>
        <View
          style={[
            styles.fill,
            { width: `${Math.min(100, rate)}%`, backgroundColor: t.colors.primary },
          ]}
        />
      </View>
    </View>
  );
}

function Empty({ text }: { text: string }) {
  return (
    <Text tone="muted" style={styles.empty}>
      {text}
    </Text>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  kpis: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  kpisInline: { flexDirection: 'row', padding: spacing.sm },
  kpi: {
    flexBasis: '31%',
    flexGrow: 1,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 2,
  },
  kpiFlat: { flexBasis: '30%', padding: spacing.sm, alignItems: 'center' },
  barsWrap: { padding: spacing.md, gap: spacing.xs },
  bars: { height: 96, flexDirection: 'row', alignItems: 'flex-end', gap: 2 },
  bar: { flex: 1, borderRadius: 2, minHeight: 2 },
  barLabels: { flexDirection: 'row', justifyContent: 'space-between' },
  meter: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, gap: spacing.xs },
  meterHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  track: { height: 8, borderRadius: 4, overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4 },
  empty: { padding: spacing.md },
});
