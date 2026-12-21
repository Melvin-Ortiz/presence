// Help center articles: one source for the app (Centro de ayuda) and the public help page
// (site/ayuda, built by scripts/build-help.mjs). Plain data, no imports, so Node can read it.
// Every answer is checked against what the app does today; keep them in sync when a behavior
// changes. Short sentences, one idea each. «{saver}» is replaced by the battery saver text.

export type HelpTopic = 'map' | 'circles' | 'chats' | 'friends' | 'alerts' | 'privacy' | 'account';

export const HELP_TOPICS: { id: HelpTopic; label: string; icon: string }[] = [
  { id: 'map', label: 'Mapa', icon: 'map-outline' },
  { id: 'circles', label: 'Círculos', icon: 'people-outline' },
  { id: 'chats', label: 'Chats', icon: 'chatbubbles-outline' },
  { id: 'friends', label: 'Amigos', icon: 'person-add-outline' },
  { id: 'alerts', label: 'Avisos', icon: 'notifications-outline' },
  { id: 'privacy', label: 'Privacidad', icon: 'lock-closed-outline' },
  { id: 'account', label: 'Cuenta', icon: 'person-circle-outline' },
];

export type Article = {
  slug: string;
  topic: HelpTopic;
  q: string;
  a: string;
  /** Extra numbered steps, shown under the answer. */
  steps?: string[];
  action?: { label: string; href: string };
  /** Only shown on this platform. */
  platform?: 'ios' | 'android';
};

export const ARTICLES: Article[] = [
  // Mapa ------------------------------------------------------------------------------------------
  {
    slug: 'no-aparezco-en-el-mapa',
    topic: 'map',
    q: '¿No aparezco en el mapa?',
    a: 'Enciende la ubicación del teléfono y da a Presence el permiso «Siempre». Si estás en pausa, tu círculo te ve «En pausa».',
    steps: [
      'Abre Ajustes › Estado de permisos y revisa que todo esté en verde.',
      'Revisa que no tengas una pausa activa en Pausa.',
      'Abre el mapa con internet: tu punto se envía al momento.',
    ],
    action: { label: 'Revisar permisos', href: '/settings/permissions' },
  },
  {
    slug: 'hora-vieja',
    topic: 'map',
    q: 'Alguien sale con una hora vieja',
    a: 'Su teléfono no envía ubicación: puede estar sin internet, apagado, en pausa o con el ahorro de batería del sistema activo.',
  },
  {
    slug: 'pausar-ubicacion',
    topic: 'map',
    q: '¿Cómo pauso mi ubicación?',
    a: 'En Pausa eliges cuánto tiempo o una fecha exacta. Los chats siguen funcionando.',
    action: { label: 'Ir a Pausa', href: '/pause' },
  },
  {
    slug: 'bateria',
    topic: 'map',
    q: '¿Gasta mucha batería?',
    a: 'Está pensada para gastar poco. Con el ahorro de batería: {saver}',
  },
  {
    slug: 'ubicacion-poco-precisa',
    topic: 'map',
    q: 'La ubicación no es exacta',
    a: 'Dentro de edificios el GPS pierde precisión y el teléfono usa wifi o antenas. Al salir al aire libre se corrige sola.',
  },
  {
    slug: 'android-cierra-presence',
    topic: 'map',
    q: 'Android deja de enviar mi ubicación',
    a: 'Algunas marcas cierran apps en segundo plano para ahorrar batería. Quita a Presence de la optimización de batería.',
    steps: [
      'Abre los ajustes del teléfono › Apps › Presence › Batería.',
      'Elige «Sin restricciones» o «No optimizar».',
      'En Xiaomi, Huawei o Samsung, permite también el inicio automático.',
    ],
    platform: 'android',
  },

  // Círculos --------------------------------------------------------------------------------------
  {
    slug: 'invitar-a-mi-circulo',
    topic: 'circles',
    q: '¿Cómo invito a alguien?',
    a: 'Abre el círculo y comparte su código. La otra persona lo escribe en «Unirme».',
    action: { label: 'Ir a Mis círculos', href: '/circles' },
  },
  {
    slug: 'codigo-no-funciona',
    topic: 'circles',
    q: 'El código no funciona',
    a: 'Cada código dura 48 horas y sirve una vez. Pide uno nuevo a quien administra el círculo.',
  },
  {
    slug: 'varios-circulos',
    topic: 'circles',
    q: '¿Puedo estar en varios círculos?',
    a: 'Sí. En el mapa eliges qué círculo ver, y cada uno tiene su propio chat.',
  },
  {
    slug: 'salir-de-un-circulo',
    topic: 'circles',
    q: '¿Cómo salgo de un círculo?',
    a: 'Abre el círculo y toca «Salir del círculo». Dejarán de verte al instante.',
    action: { label: 'Ir a Mis círculos', href: '/circles' },
  },
  {
    slug: 'invitar-amigos-al-circulo',
    topic: 'circles',
    q: '¿Puedo sumar amigos sin código?',
    a: 'Sí. En el círculo toca «Invitar amigos» y elige a tus amigos de Presence. Les llega una invitación que aceptan o no.',
  },

  // Chats -----------------------------------------------------------------------------------------
  {
    slug: 'enviar-ubicacion-o-foto',
    topic: 'chats',
    q: '¿Enviar ubicación o foto?',
    a: 'En el chat toca «+» junto al cuadro de texto.',
  },
  {
    slug: 'nota-de-voz',
    topic: 'chats',
    q: '¿Cómo envío una nota de voz?',
    a: 'Mantén pulsado el micrófono y suelta para enviar. Desliza a la izquierda para cancelar o hacia arriba para grabar sin manos.',
  },
  {
    slug: 'borrar-mensaje',
    topic: 'chats',
    q: '¿Puedo borrar un mensaje?',
    a: 'Mantén pulsado tu mensaje y elige eliminar. Desaparece para todos.',
  },
  {
    slug: 'silenciar-chat',
    topic: 'chats',
    q: '¿Cómo silencio un chat?',
    a: 'En el chat, abre el menú de arriba a la derecha y elige «Silenciar avisos».',
  },
  {
    slug: 'mensaje-privado',
    topic: 'chats',
    q: '¿Cómo escribo en privado?',
    a: 'En Chats toca «Nuevo chat» y elige a la persona. Para un grupo, elige «Nuevo grupo».',
    action: { label: 'Ir a Chats', href: '/chats' },
  },
  {
    slug: 'solicitudes-de-mensaje',
    topic: 'chats',
    q: '¿Qué son las solicitudes de mensaje?',
    a: 'Si alguien que no es tu amigo te escribe, su mensaje espera en Solicitudes. Tú decides si aceptas, ignoras o bloqueas.',
    action: { label: 'Ver solicitudes', href: '/chats/requests' },
  },

  // Amigos ----------------------------------------------------------------------------------------
  {
    slug: 'agregar-amigos',
    topic: 'friends',
    q: '¿Cómo agrego amigos?',
    a: 'En Amigos toca «Agregar amigos» y busca por nombre de usuario. La otra persona acepta tu solicitud.',
    action: { label: 'Ir a Amigos', href: '/friends' },
  },
  {
    slug: 'no-me-encuentran',
    topic: 'friends',
    q: 'No me encuentran al buscar',
    a: 'Revisa que tengas un nombre de usuario y «Aparecer en búsquedas» activado en Privacidad social.',
    action: { label: 'Privacidad social', href: '/settings/social' },
  },
  {
    slug: 'bloquear',
    topic: 'friends',
    q: '¿Cómo bloqueo a alguien?',
    a: 'Abre su perfil y toca «Bloquear». No te escribe, no te ve ni te busca, y no se le avisa.',
    action: { label: 'Ver bloqueados', href: '/settings/blocked' },
  },
  {
    slug: 'reportar',
    topic: 'friends',
    q: '¿Cómo reporto a alguien?',
    a: 'Abre su perfil o mantén pulsado su mensaje y toca «Reportar». Lo revisa una persona del equipo y no le decimos quién fue.',
  },
  {
    slug: 'apelar',
    topic: 'friends',
    q: 'Me limitaron la cuenta, ¿y ahora?',
    a: 'En Ajustes › Avisos y reportes ves el motivo y la duración. Si crees que es un error, toca «Apelar».',
    action: { label: 'Avisos y reportes', href: '/settings/notices' },
  },

  // Avisos ----------------------------------------------------------------------------------------
  {
    slug: 'no-llegan-avisos',
    topic: 'alerts',
    q: '¿No me llegan los avisos?',
    a: 'En Android llegan directo al teléfono: revisa que «Avisos en este teléfono» esté activado en Ajustes › Avisos de mensajes. En iPhone llegan por la app gratuita ntfy: sigue la guía y envía una prueba.',
    action: { label: 'Configurar avisos', href: '/settings/notifications' },
  },
  {
    slug: 'avisos-privados',
    topic: 'alerts',
    q: '¿Los avisos son privados?',
    a: 'Sí. Solo dicen quién te escribió, nunca el texto.',
  },

  // Privacidad ------------------------------------------------------------------------------------
  {
    slug: 'quien-ve-mi-ubicacion',
    topic: 'privacy',
    q: '¿Quién puede ver dónde estoy?',
    a: 'Solo las personas de tus círculos. El historial se borra solo a los 7 días.',
    action: { label: 'Privacidad y datos', href: '/settings/privacy' },
  },
  {
    slug: 'descargar-mis-datos',
    topic: 'privacy',
    q: '¿Puedo descargar mis datos?',
    a: 'Sí. En Privacidad y datos toca «Descargar mis datos». Recibes un archivo con todo lo que guardamos de ti.',
    action: { label: 'Privacidad y datos', href: '/settings/privacy' },
  },
  {
    slug: 'estadisticas-de-uso',
    topic: 'privacy',
    q: '¿Qué son las estadísticas de uso?',
    a: 'Contamos qué pantallas se usan y qué errores salen, sin ubicación ni mensajes. Puedes apagarlas y borrarlas en Privacidad y datos.',
    action: { label: 'Privacidad y datos', href: '/settings/privacy' },
  },

  // Cuenta ----------------------------------------------------------------------------------------
  {
    slug: 'cambiar-foto',
    topic: 'account',
    q: '¿Cómo cambio mi foto?',
    a: 'En Ajustes toca «Editar» junto a tu nombre. Ahí cambias foto, nombre, estado y color.',
    action: { label: 'Editar perfil', href: '/settings/profile' },
  },
  {
    slug: 'olvide-mi-contrasena',
    topic: 'account',
    q: 'Olvidé mi contraseña',
    a: 'Si tienes la sesión abierta, cámbiala en Ajustes › Cambiar contraseña. Si no puedes entrar, escríbenos desde la página de ayuda con tu correo.',
    action: { label: 'Cambiar contraseña', href: '/settings/password' },
  },
  {
    slug: 'actualizaciones',
    topic: 'account',
    q: '¿Cómo se actualiza Presence?',
    a: 'Las mejoras llegan solas y se aplican al reiniciar la app. Algunas piden instalar una versión nueva.',
    action: { label: 'Ver novedades', href: '/settings/releases' },
  },
  {
    slug: 'iphone-dejo-de-abrir',
    topic: 'account',
    q: 'En iPhone la app dejó de abrir',
    a: 'La firma gratuita dura 7 días. Conecta el iPhone por cable a tu computador y vuelve a pasar el IPA por Sideloadly: se instala encima y conserva tus datos.',
    platform: 'ios',
  },
  {
    slug: 'presence-no-funciona',
    topic: 'account',
    q: 'Presence no funciona para nadie',
    a: 'Mira la página de estado: ahí avisamos si hay una falla y cuándo se resuelve. Lo que envíes se guarda en tu teléfono.',
  },
  {
    slug: 'contactar-soporte',
    topic: 'account',
    q: '¿Cómo hablo con soporte?',
    a: 'En Ayuda toca «Escribir a soporte». Te respondemos en la app, en Mis consultas, y te avisamos por correo.',
    action: { label: 'Escribir a soporte', href: '/settings/report' },
  },
  {
    slug: 'eliminar-cuenta',
    topic: 'account',
    q: '¿Cómo elimino mi cuenta?',
    a: 'En Ajustes › Cuenta › Eliminar cuenta. Se borra todo y no se puede deshacer.',
  },
];

/** Response time promised to people, per category (docs/SOPORTE.md). */
export const SUPPORT_PROMISE = 'Te respondemos en menos de 48 horas.';
