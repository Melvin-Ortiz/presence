import { foldText } from '@/features/chat/model';

export type HelpTopic = 'map' | 'circles' | 'chats' | 'alerts' | 'account';

export const HELP_TOPICS: { id: HelpTopic; label: string; icon: string }[] = [
  { id: 'map', label: 'Mapa', icon: 'map-outline' },
  { id: 'circles', label: 'Círculos', icon: 'people-outline' },
  { id: 'chats', label: 'Chats', icon: 'chatbubbles-outline' },
  { id: 'alerts', label: 'Avisos', icon: 'notifications-outline' },
  { id: 'account', label: 'Cuenta', icon: 'person-circle-outline' },
];

export type Faq = {
  topic: HelpTopic;
  q: string;
  a: string;
  action?: { label: string; href: string };
  /** Only shown on this platform. */
  platform?: 'ios' | 'android';
};

/**
 * Every answer is checked against what the app does today; keep them in sync when a behavior
 * changes. Short sentences, one idea each.
 */
export function buildFaqs(saver: string): Faq[] {
  return [
    {
      topic: 'map',
      q: '¿No aparezco en el mapa?',
      a: 'Enciende la ubicación del teléfono y da a Presence el permiso «Siempre». Si estás en pausa, tu círculo te ve «En pausa».',
      action: { label: 'Revisar permisos', href: '/settings/permissions' },
    },
    {
      topic: 'map',
      q: 'Alguien sale con una hora vieja',
      a: 'Su teléfono no envía ubicación: puede estar sin internet, apagado, en pausa o con el ahorro de batería del sistema activo.',
    },
    {
      topic: 'map',
      q: '¿Cómo pauso mi ubicación?',
      a: 'En Pausa eliges cuánto tiempo o una fecha exacta. Los chats siguen funcionando.',
      action: { label: 'Ir a Pausa', href: '/pause' },
    },
    {
      topic: 'map',
      q: '¿Gasta mucha batería?',
      a: `Está pensada para gastar poco. Con el ahorro de batería: ${saver.charAt(0).toLowerCase()}${saver.slice(1)}`,
    },
    {
      topic: 'map',
      q: '¿Quién puede ver dónde estoy?',
      a: 'Solo las personas de tus círculos. El historial se borra solo a los 7 días.',
      action: { label: 'Privacidad y datos', href: '/settings/privacy' },
    },
    {
      topic: 'circles',
      q: '¿Cómo invito a alguien?',
      a: 'Abre el círculo y comparte su código. La otra persona lo escribe en «Unirme».',
      action: { label: 'Ir a Mis círculos', href: '/circles' },
    },
    {
      topic: 'circles',
      q: 'El código no funciona',
      a: 'Cada código dura 48 horas y sirve una vez. Pide uno nuevo a quien administra el círculo.',
    },
    {
      topic: 'circles',
      q: '¿Puedo estar en varios círculos?',
      a: 'Sí. En el mapa eliges qué círculo ver, y cada uno tiene su propio chat.',
    },
    {
      topic: 'circles',
      q: '¿Cómo salgo de un círculo?',
      a: 'Abre el círculo y toca «Salir del círculo». Dejarán de verte al instante.',
      action: { label: 'Ir a Mis círculos', href: '/circles' },
    },
    {
      topic: 'chats',
      q: '¿Enviar ubicación o foto?',
      a: 'En el chat toca «+» junto al cuadro de texto.',
    },
    {
      topic: 'chats',
      q: '¿Cómo envío una nota de voz?',
      a: 'Mantén pulsado el micrófono y suelta para enviar. Desliza a la izquierda para cancelar o hacia arriba para grabar sin manos.',
    },
    {
      topic: 'chats',
      q: '¿Puedo borrar un mensaje?',
      a: 'Mantén pulsado tu mensaje y elige eliminar. Desaparece para todos.',
    },
    {
      topic: 'chats',
      q: '¿Cómo silencio un chat?',
      a: 'En el chat, abre el menú de arriba a la derecha y elige «Silenciar avisos».',
    },
    {
      topic: 'alerts',
      q: '¿No me llegan los avisos?',
      a: 'Llegan por la app gratuita ntfy. Sigue la guía de Avisos y envía una prueba.',
      action: { label: 'Configurar avisos', href: '/settings/notifications' },
    },
    {
      topic: 'alerts',
      q: '¿Los avisos son privados?',
      a: 'Sí. Solo dicen quién te escribió, nunca el texto.',
    },
    {
      topic: 'account',
      q: '¿Cómo cambio mi foto?',
      a: 'En Ajustes toca «Editar» junto a tu nombre. Ahí cambias foto, nombre, estado y color.',
      action: { label: 'Editar perfil', href: '/settings/profile' },
    },
    {
      topic: 'account',
      q: '¿Cómo se actualiza Presence?',
      a: 'Las mejoras llegan solas y se aplican al reiniciar la app. Algunas piden instalar una versión nueva.',
      action: { label: 'Ver novedades', href: '/settings/releases' },
    },
    {
      topic: 'account',
      q: 'En iPhone la app dejó de abrir',
      a: 'Si la instalaste con SideStore o AltStore, ábrelo y renueva Presence: la firma gratuita dura 7 días.',
      platform: 'ios',
    },
    {
      topic: 'account',
      q: '¿Cómo elimino mi cuenta?',
      a: 'En Ajustes › Cuenta › Eliminar cuenta. Se borra todo y no se puede deshacer.',
    },
  ];
}

/** Accent- and case-insensitive search over questions and answers, within one topic or all. */
export function searchFaqs(
  faqs: Faq[],
  query: string,
  topic: HelpTopic | null,
  platform: 'ios' | 'android' | string,
): Faq[] {
  const words = foldText(query.trim()).split(/\s+/).filter(Boolean);
  return faqs.filter((f) => {
    if (f.platform && f.platform !== platform) return false;
    if (topic && f.topic !== topic) return false;
    if (!words.length) return true;
    const hay = foldText(`${f.q} ${f.a}`);
    return words.every((w) => hay.includes(w));
  });
}
