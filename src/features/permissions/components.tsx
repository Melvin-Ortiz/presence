import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  askToEnableLocation,
  LOCATION_SERVICES,
  locationServicesEnabled,
  reportCurrentPosition,
} from '@/location/services';
import { queryKeys } from '@/lib/query';
import { PERMISSIONS, type PermissionEntry, type PermissionId } from '@/permissions/catalog';
import { MANUFACTURER_GUIDES } from '@/permissions/manufacturers';
import {
  bannerText,
  LIGHT_LABEL,
  lightFor,
  stateLabel,
  type Light,
  type PermissionState,
} from '@/permissions/status';
import { currentManufacturer, currentPlatform } from '@/permissions/system';
import { usePermissions } from '@/permissions/use-permissions';
import { Body, Title } from '@/ui/components';
import { colors, spacing } from '@/ui/theme';

const LIGHT_COLOR: Record<Light, string> = {
  green: colors.ok,
  yellow: colors.warn,
  red: colors.danger,
};

/** The explanation shown before any system dialog (docs/03: title, what, why, how, if denied). */
export function PermissionExplainer({ entry }: { entry: PermissionEntry }) {
  const how = entry.how?.[currentPlatform];
  return (
    <View style={styles.explainer}>
      <Title>{entry.title}</Title>
      <Section label="Qué es" text={entry.what} />
      <Section label="Para qué lo usamos" text={entry.why} />
      {how ? <Section label="Cómo" text={how} /> : null}
      {entry.id === 'battery' ? <ManufacturerSteps /> : null}
      <Section label="Si no lo das" text={entry.ifDenied} />
    </View>
  );
}

function Section({ label, text }: { label: string; text: string }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionLabel}>{label}</Text>
      <Body>{text}</Body>
    </View>
  );
}

export function ManufacturerSteps() {
  const guide = MANUFACTURER_GUIDES[currentManufacturer()];
  return (
    <View style={styles.section}>
      <Text style={styles.sectionLabel}>Además, en {guide.name}</Text>
      {guide.steps.map((step, i) => (
        <Body key={step}>{`${i + 1}. ${step}`}</Body>
      ))}
    </View>
  );
}

export function StatusLight({ id, state }: { id: PermissionId; state?: PermissionState }) {
  const light = lightFor(id, state);
  return (
    <View
      style={styles.lightRow}
      accessible
      accessibilityLabel={`${PERMISSIONS[id].title}: ${LIGHT_LABEL[light]}. ${stateLabel(state)}`}
    >
      <View style={[styles.dot, { backgroundColor: LIGHT_COLOR[light] }]} />
      <Text style={[styles.lightLabel, { color: LIGHT_COLOR[light] }]}>{LIGHT_LABEL[light]}</Text>
    </View>
  );
}

/** Red banner when a required permission is missing (docs/03, "Comprobación continua"). */
/** True/false once known; re-checked whenever the app returns to the foreground. */
export function useLocationServices() {
  return useQuery({
    queryKey: queryKeys.locationServices,
    queryFn: locationServicesEnabled,
    staleTime: 0,
    refetchOnWindowFocus: 'always',
    refetchInterval: 15_000,
    retry: false,
  });
}

function LocationServicesBanner() {
  const queryClient = useQueryClient();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${LOCATION_SERVICES.title}. ${LOCATION_SERVICES.body} ${LOCATION_SERVICES.action}`}
      onPress={async () => {
        const on = await askToEnableLocation().catch(() => false);
        await queryClient.invalidateQueries({ queryKey: queryKeys.locationServices });
        if (on) void reportCurrentPosition();
      }}
      style={styles.banner}
    >
      <Text style={[styles.bannerText, styles.bannerTitle]}>{LOCATION_SERVICES.title}</Text>
      <Text style={styles.bannerText}>
        {LOCATION_SERVICES.body} <Text style={styles.bannerLink}>{LOCATION_SERVICES.action}</Text>
      </Text>
      {currentPlatform === 'ios' ? (
        <Text style={styles.bannerText}>{LOCATION_SERVICES.iosHint}</Text>
      ) : null}
    </Pressable>
  );
}

export function PermissionBanner() {
  const { data: snapshot } = usePermissions();
  const services = useLocationServices();
  if (services.data === false) return <LocationServicesBanner />;
  if (!snapshot) return null;
  const text = bannerText(currentPlatform, snapshot);
  if (!text) return null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${text} Arreglar`}
      onPress={() => router.push('/settings/permissions')}
      style={styles.banner}
    >
      <Text style={styles.bannerText}>
        {text} <Text style={styles.bannerLink}>Arreglar</Text>
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  explainer: { gap: spacing.md },
  section: { gap: spacing.xs },
  sectionLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.muted,
    textTransform: 'uppercase',
  },
  lightRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  dot: { width: 14, height: 14, borderRadius: 7 },
  lightLabel: { fontSize: 16, fontWeight: '700' },
  banner: {
    backgroundColor: colors.dangerSurface,
    borderColor: colors.danger,
    borderWidth: 1,
    borderRadius: 12,
    padding: spacing.md,
  },
  bannerText: { color: colors.danger, fontSize: 16 },
  bannerTitle: { fontWeight: '700' },
  bannerLink: { fontWeight: '700', textDecorationLine: 'underline' },
});
