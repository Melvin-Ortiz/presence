import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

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
import { Icon, Text, Title, type IconName } from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { fontFamily, radius, spacing, type Palette } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

function lightColor(c: Palette, light: Light): [string, string] {
  if (light === 'green') return [c.ok, c.okSoft];
  if (light === 'yellow') return [c.warn, c.warnSoft];
  return [c.danger, c.dangerSoft];
}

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
      <Text variant="overline" tone="subtle">
        {label}
      </Text>
      <Text>{text}</Text>
    </View>
  );
}

export function ManufacturerSteps() {
  const guide = MANUFACTURER_GUIDES[currentManufacturer()];
  return (
    <View style={styles.section}>
      <Text variant="overline" tone="subtle">
        Además, en {guide.name}
      </Text>
      {guide.steps.map((step, i) => (
        <Text key={step} tone="muted">{`${i + 1}. ${step}`}</Text>
      ))}
    </View>
  );
}

export function StatusLight({ id, state }: { id: PermissionId; state?: PermissionState }) {
  const t = useTheme();
  const light = lightFor(id, state);
  const [fg, bg] = lightColor(t.colors, light);
  return (
    <View
      style={[styles.lightRow, { backgroundColor: bg }]}
      accessible
      accessibilityLabel={`${PERMISSIONS[id].title}: ${LIGHT_LABEL[light]}. ${stateLabel(state)}`}
    >
      <View style={[styles.dot, { backgroundColor: fg }]} />
      <Text variant="label" color={fg}>
        {LIGHT_LABEL[light]} · {stateLabel(state)}
      </Text>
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
    // While the "location is off" banner shows, look again every 3 s so it goes away as soon as
    // the person turns location on (also from the quick settings panel, which fires no focus event).
    refetchInterval: (query) => (query.state.data === false ? 3_000 : 15_000),
    retry: false,
  });
}

function Banner({
  icon,
  title,
  body,
  action,
  onPress,
}: {
  icon: IconName;
  title?: string;
  body: string;
  action: string;
  onPress: () => void;
}) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title ? `${title}. ` : ''}${body} ${action}`}
      onPress={() => {
        haptics.warning();
        onPress();
      }}
      style={({ pressed }) => [
        styles.banner,
        { backgroundColor: t.colors.dangerSoft, borderColor: t.colors.danger },
        pressed && styles.pressed,
      ]}
    >
      <View style={[styles.bannerIcon, { backgroundColor: t.colors.danger }]}>
        <Icon name={icon} size={18} color={t.colors.onDanger} />
      </View>
      <View style={styles.flex}>
        {title ? (
          <Text variant="label" tone="danger" style={styles.bold}>
            {title}
          </Text>
        ) : null}
        <Text variant="caption" tone="danger">
          {body}
        </Text>
        <Text variant="label" tone="danger" style={styles.bold}>
          {action} ›
        </Text>
      </View>
    </Pressable>
  );
}

function LocationServicesBanner() {
  const queryClient = useQueryClient();
  return (
    <Banner
      icon="location-outline"
      title={LOCATION_SERVICES.title}
      body={
        currentPlatform === 'ios'
          ? `${LOCATION_SERVICES.body} ${LOCATION_SERVICES.iosHint}`
          : LOCATION_SERVICES.body
      }
      action={LOCATION_SERVICES.action}
      onPress={async () => {
        const on = await askToEnableLocation().catch(() => false);
        await queryClient.invalidateQueries({ queryKey: queryKeys.locationServices });
        if (on) void reportCurrentPosition();
      }}
    />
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
    <Banner
      icon="shield-outline"
      body={text}
      action="Arreglar"
      onPress={() => router.push('/settings/permissions')}
    />
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 2 },
  bold: { fontFamily: fontFamily.bold },
  pressed: { opacity: 0.85 },
  explainer: { gap: spacing.md },
  section: { gap: spacing.xs },
  lightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.pill,
  },
  dot: { width: 10, height: 10, borderRadius: 5 },
  banner: {
    flexDirection: 'row',
    gap: spacing.sm + 4,
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: spacing.md - 2,
  },
  bannerIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
