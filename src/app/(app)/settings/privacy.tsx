import { router } from 'expo-router';

import { Divider, ListRow, Screen, Section, Text } from '@/ui/components';

export default function Privacy() {
  return (
    <Screen>
      <Text tone="muted">
        Presence existe para que estés cerca de tu gente sin renunciar a tu privacidad. Esto es lo
        que usa, para qué y cómo lo controlas.
      </Text>
      <Section title="Qué datos usa">
        <ListRow
          icon="location-outline"
          title="Tu ubicación"
          subtitle="Para ponerte en el mapa de tus círculos, también en segundo plano mientras compartes."
        />
        <Divider inset={60} />
        <ListRow
          icon="battery-half-outline"
          title="Batería y movimiento"
          subtitle="Para mostrar tu batería a tu círculo y ahorrar energía cuando estás quieto."
        />
        <Divider inset={60} />
        <ListRow
          icon="person-circle-outline"
          title="Tu perfil"
          subtitle="Nombre, foto, estado y color, para que te reconozcan."
        />
        <Divider inset={60} />
        <ListRow
          icon="chatbubbles-outline"
          title="Tus mensajes"
          subtitle="Para entregarlos a las personas de la conversación."
        />
      </Section>
      <Section title="Quién lo ve">
        <ListRow
          icon="eye-off-outline"
          title="Solo tus círculos"
          subtitle="Nadie fuera de tus círculos puede ver tu ubicación ni tu perfil."
        />
        <Divider inset={60} />
        <ListRow
          icon="notifications-outline"
          title="Avisos sin contenido"
          subtitle="Los avisos de mensajes pasan por ntfy sin el texto del mensaje."
        />
        <Divider inset={60} />
        <ListRow
          icon="ban-outline"
          title="Sin anuncios ni rastreo"
          subtitle="Presence no vende datos ni usa servicios de publicidad o analítica."
        />
      </Section>
      <Section title="Cuánto se guarda">
        <ListRow
          icon="time-outline"
          title="Historial de 7 días"
          subtitle="Los puntos de ubicación más antiguos se borran solos cada día."
        />
      </Section>
      <Section title="Tu control">
        <ListRow
          icon="pause-circle-outline"
          title="Pausa cuando quieras"
          subtitle="Deja de compartir durante un rato o sin límite."
          onPress={() => router.push('/pause')}
        />
        <Divider inset={60} />
        <ListRow
          icon="shield-checkmark-outline"
          title="Permisos"
          subtitle="Mira y cambia qué permisos tiene Presence."
          onPress={() => router.push('/settings/permissions')}
        />
        <Divider inset={60} />
        <ListRow
          icon="trash-outline"
          title="Eliminar tu cuenta"
          subtitle="Desde Ajustes › Cuenta. Se borran todos tus datos."
        />
      </Section>
    </Screen>
  );
}
