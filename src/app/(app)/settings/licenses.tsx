import { Linking, View } from 'react-native';

import { Divider, ListRow, Screen, Section, Text } from '@/ui/components';

const LICENSES: {
  name: string;
  license: string;
  url: string;
  icon:
    | 'map-outline'
    | 'code-slash-outline'
    | 'text-outline'
    | 'notifications-outline'
    | 'server-outline';
}[] = [
  {
    name: 'Datos del mapa · OpenStreetMap',
    license: 'ODbL · © OpenStreetMap contributors',
    url: 'https://www.openstreetmap.org/copyright',
    icon: 'map-outline',
  },
  {
    name: 'Teselas del mapa · OpenFreeMap',
    license: 'Servicio gratuito y abierto',
    url: 'https://openfreemap.org',
    icon: 'map-outline',
  },
  {
    name: 'MapLibre Native',
    license: 'BSD 2-Clause',
    url: 'https://github.com/maplibre/maplibre-native',
    icon: 'map-outline',
  },
  {
    name: 'React Native',
    license: 'MIT',
    url: 'https://github.com/facebook/react-native',
    icon: 'code-slash-outline',
  },
  { name: 'Expo', license: 'MIT', url: 'https://github.com/expo/expo', icon: 'code-slash-outline' },
  {
    name: 'Reanimated',
    license: 'MIT',
    url: 'https://github.com/software-mansion/react-native-reanimated',
    icon: 'code-slash-outline',
  },
  {
    name: 'TanStack Query',
    license: 'MIT',
    url: 'https://github.com/TanStack/query',
    icon: 'code-slash-outline',
  },
  {
    name: 'Supabase',
    license: 'MIT · Apache 2.0',
    url: 'https://github.com/supabase/supabase-js',
    icon: 'server-outline',
  },
  {
    name: 'Ionicons',
    license: 'MIT',
    url: 'https://github.com/ionic-team/ionicons',
    icon: 'code-slash-outline',
  },
  {
    name: 'Tipografía Inter',
    license: 'SIL Open Font License',
    url: 'https://rsms.me/inter/',
    icon: 'text-outline',
  },
  {
    name: 'ntfy',
    license: 'Apache 2.0 · GPLv2',
    url: 'https://ntfy.sh',
    icon: 'notifications-outline',
  },
];

export default function Licenses() {
  return (
    <Screen>
      <Text tone="muted">
        Presence se construye con software libre y datos abiertos. Gracias a sus autores. Toca uno
        para ver su licencia.
      </Text>
      <Section>
        {LICENSES.map((l, i) => (
          <View key={l.name}>
            {i > 0 ? <Divider inset={60} /> : null}
            <ListRow
              icon={l.icon}
              title={l.name}
              subtitle={l.license}
              onPress={() => void Linking.openURL(l.url)}
            />
          </View>
        ))}
      </Section>
    </Screen>
  );
}
