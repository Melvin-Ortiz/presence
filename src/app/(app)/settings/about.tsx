import Constants from 'expo-constants';
import { Linking } from 'react-native';

import { Divider, EmptyState, ListRow, Screen, Section, Text } from '@/ui/components';

// Everything here is free and open: no ads, no tracking, no paid services (docs/07).
export default function About() {
  const version = Constants.expoConfig?.version ?? '';
  return (
    <Screen>
      <EmptyState
        icon="location"
        title="Presence"
        body={`Versión ${version}. Ubicación en tiempo real y chat para tus círculos de confianza.`}
      />
      <Section
        title="Tu privacidad"
        footer="Puedes pausar cuando quieras y eliminar tu cuenta desde Ajustes; se borran todos tus datos."
      >
        <ListRow
          icon="eye-off-outline"
          title="Solo tus círculos te ven"
          subtitle="Nadie fuera de tus círculos puede ver tu ubicación ni tu perfil."
        />
        <Divider inset={60} />
        <ListRow
          icon="time-outline"
          title="Historial de 7 días"
          subtitle="Los puntos más antiguos se borran solos cada día."
        />
        <Divider inset={60} />
        <ListRow
          icon="ban-outline"
          title="Sin anuncios ni rastreo"
          subtitle="Presence no vende datos ni usa servicios de publicidad."
        />
      </Section>
      <Section title="Créditos">
        <ListRow
          icon="map-outline"
          title="Mapas"
          subtitle="© OpenStreetMap contributors · OpenFreeMap"
          onPress={() => Linking.openURL('https://www.openstreetmap.org/copyright')}
        />
        <Divider inset={60} />
        <ListRow
          icon="text-outline"
          title="Tipografía Inter"
          subtitle="SIL Open Font License"
          onPress={() => Linking.openURL('https://rsms.me/inter/')}
        />
        <Divider inset={60} />
        <ListRow
          icon="notifications-outline"
          title="Avisos con ntfy"
          subtitle="ntfy.sh, código abierto"
          onPress={() => Linking.openURL('https://ntfy.sh')}
        />
      </Section>
      <Text variant="caption" tone="subtle" align="center">
        Hecho con cariño para estar cerca de los tuyos.
      </Text>
    </Screen>
  );
}
