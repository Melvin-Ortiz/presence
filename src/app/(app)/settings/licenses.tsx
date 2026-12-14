import { Stack } from 'expo-router';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { Icon, Screen, Text, type IconName } from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { HeaderArt, IdentityHeader, useIdentityHeaderOptions } from '@/ui/IdentityHeader';
import { Gem, Tile } from '@/ui/depth';
import { radius, spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

type Credit = { name: string; role: string; license: string; url: string };

// Licenses checked against each package's own package.json / LICENSE.
// Each group has its own accent, used on the letter badges.
const GROUPS: { title: string; icon: IconName; color: string; items: Credit[] }[] = [
  {
    title: 'Mapa',
    color: '#0EA5E9',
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
        name: 'OpenMapTiles',
        role: 'Diseño de las teselas',
        license: 'CC BY 4.0',
        url: 'https://openmaptiles.org',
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
    color: '#6366F1',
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
    color: '#10B981',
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
    color: '#EC4899',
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

      <Tile style={[styles.card, styles.thanks]}>
        <Gem color={t.colors.primary} size={42} round>
          <Icon name="heart" size={20} color="#FFFFFF" />
        </Gem>
        <View style={styles.flex}>
          <Text variant="bodyStrong">{`Gracias a ${TOTAL} proyectos`}</Text>
          <Text variant="caption" tone="muted">
            Toca uno para ver su licencia.
          </Text>
        </View>
      </Tile>

      {GROUPS.map((g) => (
        <View key={g.title} style={styles.group}>
          <View style={styles.groupTitle} accessibilityRole="header">
            <Icon name={g.icon} size={14} color={t.colors.subtle} />
            <Text variant="overline" tone="subtle">
              {g.title}
            </Text>
          </View>
          <Tile style={[styles.card]}>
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
                <Gem color={g.color} size={36}>
                  <Text variant="label" color="#FFFFFF">
                    {c.name.charAt(0).toUpperCase()}
                  </Text>
                </Gem>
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
                <Icon name="open-outline" size={16} color={t.colors.subtle} plain />
              </Pressable>
            ))}
          </Tile>
        </View>
      ))}

      <Text variant="caption" tone="muted" align="center" style={styles.footer}>
        © colaboradores de OpenStreetMap · OpenMapTiles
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
  chip: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.pill },
  footer: { paddingHorizontal: spacing.lg },
});
