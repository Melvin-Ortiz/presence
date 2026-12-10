import { Stack } from 'expo-router';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { Icon, Screen, Text, type IconName } from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { HeaderArt, IdentityHeader, useIdentityHeaderOptions } from '@/ui/IdentityHeader';
import { radius, spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

type Credit = { name: string; role: string; license: string; url: string };

// Licenses checked against each package's own package.json / LICENSE.
const GROUPS: { title: string; icon: IconName; items: Credit[] }[] = [
  {
    title: 'Mapa',
    icon: 'map-outline',
    items: [
      {
        name: 'OpenStreetMap',
        role: 'Datos del mapa',
        license: 'ODbL',
        url: 'https://www.openstreetmap.org/copyright',
      },
      {
        name: 'OpenFreeMap',
        role: 'Teselas del mapa',
        license: 'Gratis',
        url: 'https://openfreemap.org',
      },
      {
        name: 'MapLibre',
        role: 'Motor del mapa',
        license: 'BSD-2',
        url: 'https://github.com/maplibre/maplibre-native',
      },
      {
        name: 'MapLibre RN',
        role: 'Mapa en React Native',
        license: 'MIT',
        url: 'https://github.com/maplibre/maplibre-react-native',
      },
    ],
  },
  {
    title: 'App',
    icon: 'phone-portrait-outline',
    items: [
      {
        name: 'React Native',
        role: 'Base de la app',
        license: 'MIT',
        url: 'https://github.com/facebook/react-native',
      },
      { name: 'Expo', role: 'Herramientas', license: 'MIT', url: 'https://github.com/expo/expo' },
      {
        name: 'Reanimated',
        role: 'Animaciones',
        license: 'MIT',
        url: 'https://github.com/software-mansion/react-native-reanimated',
      },
      {
        name: 'TanStack Query',
        role: 'Datos en caché',
        license: 'MIT',
        url: 'https://github.com/TanStack/query',
      },
    ],
  },
  {
    title: 'Servicios',
    icon: 'cloud-outline',
    items: [
      {
        name: 'Supabase',
        role: 'Cuentas y datos',
        license: 'MIT',
        url: 'https://github.com/supabase/supabase-js',
      },
      { name: 'ntfy', role: 'Avisos', license: 'Apache 2.0', url: 'https://ntfy.sh' },
    ],
  },
  {
    title: 'Diseño',
    icon: 'color-palette-outline',
    items: [
      { name: 'Inter', role: 'Tipografía', license: 'OFL', url: 'https://rsms.me/inter/' },
      {
        name: 'Ionicons',
        role: 'Iconos',
        license: 'MIT',
        url: 'https://github.com/ionic-team/ionicons',
      },
    ],
  },
];

const TOTAL = GROUPS.reduce((n, g) => n + g.items.length, 0);

export default function Licenses() {
  const t = useTheme();
  const headerOptions = useIdentityHeaderOptions();

  return (
    <Screen>
      <Stack.Screen options={{ title: '', ...headerOptions }} />
      <IdentityHeader
        art={<HeaderArt name="headerLicenses" />}
        bleed={spacing.lg}
        style={styles.header}
      >
        <View style={styles.heroText}>
          <Text variant="title" accessibilityRole="header">
            Licencias
          </Text>
          <Text tone="muted">Hecho con código libre.</Text>
        </View>
      </IdentityHeader>

      <View
        style={[
          styles.card,
          styles.thanks,
          { backgroundColor: t.colors.surface, borderColor: t.colors.border },
        ]}
      >
        <View style={[styles.thanksIcon, { backgroundColor: t.colors.primarySoft }]}>
          <Icon name="heart" size={20} color={t.colors.primary} />
        </View>
        <View style={styles.flex}>
          <Text variant="bodyStrong">{`Gracias a ${TOTAL} proyectos`}</Text>
          <Text variant="caption" tone="muted">
            Toca uno para ver su licencia.
          </Text>
        </View>
      </View>

      {GROUPS.map((g) => (
        <View key={g.title} style={styles.group}>
          <View style={styles.groupTitle} accessibilityRole="header">
            <Icon name={g.icon} size={14} color={t.colors.subtle} />
            <Text variant="overline" tone="subtle">
              {g.title}
            </Text>
          </View>
          <View
            style={[
              styles.card,
              { backgroundColor: t.colors.surface, borderColor: t.colors.border },
            ]}
          >
            {g.items.map((c, i) => (
              <Pressable
                key={c.name}
                accessibilityRole="link"
                accessibilityLabel={`${c.name}, ${c.role}. Licencia ${c.license}`}
                onPress={() => {
                  haptics.tap();
                  Linking.openURL(c.url).catch(() => {});
                }}
                style={({ pressed }) => [
                  styles.row,
                  i > 0 && {
                    borderTopWidth: StyleSheet.hairlineWidth,
                    borderTopColor: t.colors.border,
                  },
                  pressed && { backgroundColor: t.colors.surfaceAlt },
                ]}
              >
                <View style={[styles.initial, { backgroundColor: t.colors.surfaceAlt }]}>
                  <Text variant="label" tone="primary">
                    {c.name.charAt(0).toUpperCase()}
                  </Text>
                </View>
                <View style={styles.flex}>
                  <Text variant="bodyStrong" numberOfLines={1}>
                    {c.name}
                  </Text>
                  <Text variant="caption" tone="muted" numberOfLines={1}>
                    {c.role}
                  </Text>
                </View>
                <View style={[styles.chip, { backgroundColor: t.colors.primarySoft }]}>
                  <Text variant="caption" tone="primary" numberOfLines={1}>
                    {c.license}
                  </Text>
                </View>
                <Icon name="open-outline" size={16} color={t.colors.subtle} />
              </Pressable>
            ))}
          </View>
        </View>
      ))}

      <Text variant="caption" tone="muted" align="center" style={styles.footer}>
        © colaboradores de OpenStreetMap.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 2 },
  header: { marginTop: -spacing.lg },
  heroText: { gap: spacing.xs, maxWidth: '58%' },
  card: { borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  thanks: {
    marginTop: -spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 4,
    padding: spacing.md,
  },
  thanksIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  group: { gap: spacing.sm },
  groupTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 4,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
  },
  initial: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chip: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.pill },
  footer: { paddingHorizontal: spacing.lg },
});
