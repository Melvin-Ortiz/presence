import { router } from 'expo-router';
import { View } from 'react-native';

import { Faq, ListCard } from '@/features/about/AboutParts';
import { saverDescription } from '@/features/settings/presentation';
import { Button, Divider, Screen, Text } from '@/ui/components';

const FAQS: { q: string; a: string; action?: { label: string; href: string } }[] = [
  {
    q: '¿Por qué no aparezco en el mapa?',
    a: 'Revisa que la ubicación del teléfono esté encendida y que Presence tenga permiso para usarla todo el tiempo. Si pausaste tu ubicación, tu círculo te ve «En pausa».',
    action: { label: 'Ver estado de permisos', href: '/settings/permissions' },
  },
  {
    q: '¿Cómo pauso mi ubicación?',
    a: 'Desde Pausa eliges 1 hora, 8 horas, hasta mañana, sin límite o una fecha y hora exactas. Los chats siguen funcionando.',
    action: { label: 'Ir a Pausa', href: '/pause' },
  },
  {
    q: '¿Cómo invito a alguien a mi círculo?',
    a: 'Abre el círculo y comparte su código de invitación. Quien lo reciba lo escribe en «Unirme a un círculo».',
    action: { label: 'Ir a Mis círculos', href: '/circles' },
  },
  {
    q: '¿Por qué no me llegan los avisos de mensajes?',
    a: 'Los avisos llegan a través de la app gratuita ntfy. Sigue la guía de Avisos de mensajes y envía una prueba.',
    action: { label: 'Configurar avisos', href: '/settings/notifications' },
  },
  {
    q: '¿Presence gasta mucha batería?',
    a: `Está pensada para gastar poco. Además, el ahorro de batería ${saverDescription()
      .charAt(0)
      .toLowerCase()}${saverDescription().slice(1)}`,
  },
  {
    q: '¿Cómo se actualiza Presence?',
    a: 'Las mejoras llegan solas y se aplican al reiniciar la app. Cuando cambian partes internas hace falta instalar una versión nueva que te enviará quien gestiona Presence.',
  },
  {
    q: '¿Cómo elimino mi cuenta?',
    a: 'En Ajustes › Cuenta › Eliminar cuenta. Se borran tu perfil, tus ubicaciones, tus mensajes y tus membresías, y no se puede deshacer.',
  },
];

export default function Help() {
  return (
    <Screen>
      <Text tone="muted">Respuestas rápidas a las dudas más comunes.</Text>
      <ListCard>
        {FAQS.map((f, i) => (
          <View key={f.q}>
            {i > 0 ? <Divider inset={16} /> : null}
            <Faq
              q={f.q}
              a={f.a}
              action={
                f.action
                  ? { label: f.action.label, onPress: () => router.push(f.action!.href as never) }
                  : undefined
              }
            />
          </View>
        ))}
      </ListCard>
      <Button
        label="Informar de un problema"
        icon="bug-outline"
        variant="secondary"
        onPress={() => router.push('/settings/report')}
      />
    </Screen>
  );
}
