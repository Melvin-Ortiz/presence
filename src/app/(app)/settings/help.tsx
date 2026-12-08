import { router } from 'expo-router';
import { View } from 'react-native';

import { Faq, ListCard } from '@/features/about/AboutParts';
import { saverDescription } from '@/features/settings/presentation';
import { Button, Divider, Screen, Text } from '@/ui/components';

const FAQS: { q: string; a: string; action?: { label: string; href: string } }[] = [
  {
    q: '¿No aparezco en el mapa?',
    a: 'Enciende la ubicación del teléfono y da a Presence permiso «Siempre». Si estás en pausa, te ven «En pausa».',
    action: { label: 'Ver estado de permisos', href: '/settings/permissions' },
  },
  {
    q: '¿Cómo pauso mi ubicación?',
    a: 'En Pausa eliges cuánto tiempo, o una fecha exacta. Los chats siguen funcionando.',
    action: { label: 'Ir a Pausa', href: '/pause' },
  },
  {
    q: '¿Cómo invito a alguien?',
    a: 'Abre el círculo y comparte su código. Se usa en «Unirme».',
    action: { label: 'Ir a Mis círculos', href: '/circles' },
  },
  {
    q: '¿No me llegan los avisos?',
    a: 'Llegan por la app gratuita ntfy. Sigue la guía de Avisos y envía una prueba.',
    action: { label: 'Configurar avisos', href: '/settings/notifications' },
  },
  {
    q: '¿Gasta mucha batería?',
    a: `Está pensada para gastar poco. Además, el ahorro de batería ${saverDescription()
      .charAt(0)
      .toLowerCase()}${saverDescription().slice(1)}`,
  },
  {
    q: '¿Cómo se actualiza Presence?',
    a: 'Llegan solas y se aplican al reiniciar la app. Algunas necesitan instalar una versión nueva.',
  },
  {
    q: '¿Cómo elimino mi cuenta?',
    a: 'En Ajustes › Cuenta › Eliminar cuenta. Se borra todo y no se puede deshacer.',
  },
];

export default function Help() {
  return (
    <Screen>
      <Text tone="muted">Dudas frecuentes.</Text>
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
