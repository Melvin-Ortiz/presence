// Single source of permission texts in code. Copied from docs/03-permisos.md ("Textos de cada pantalla").
// If you change a text here, change it there too (catalog.test.ts checks they match).

export type PermissionId =
  | 'location_foreground'
  | 'location_background'
  | 'location_precise'
  | 'notifications'
  | 'battery'
  | 'background_refresh'
  | 'activity';

export type Requirement = 'required' | 'recommended' | 'optional';
export type Platform = 'android' | 'ios';

export type PermissionEntry = {
  id: PermissionId;
  /** Short name used in banners: "falta {shortName}". */
  shortName: string;
  title: string;
  /** Compact name for lists (onboarding summary, permission status). */
  label: string;
  what: string;
  why: string;
  /** Platform-specific instructions shown before the system screen. */
  how?: Partial<Record<Platform, string>>;
  ifDenied: string;
  requirement: Requirement;
  platforms: readonly Platform[];
};

const BOTH = ['android', 'ios'] as const;

export const PERMISSIONS: Record<PermissionId, PermissionEntry> = {
  location_foreground: {
    id: 'location_foreground',
    shortName: 'el permiso de ubicación',
    title: 'Ver tu ubicación en el mapa',
    label: 'Ubicación en el mapa',
    what: 'Permite que Presence sepa dónde estás mientras tienes la app abierta.',
    why: 'Para ponerte en el mapa y que las personas de tu círculo te vean.',
    ifDenied: 'No aparecerás en el mapa y nadie verá tu ubicación; los chats siguen funcionando.',
    requirement: 'required',
    platforms: BOTH,
  },
  location_background: {
    id: 'location_background',
    shortName: 'la ubicación todo el tiempo',
    title: 'Seguir conectados aunque cierres la app',
    label: 'Ubicación en segundo plano',
    what: 'Permite que Presence lea tu ubicación cuando la app está en segundo plano o la pantalla apagada.',
    why: 'Para que tu círculo vea dónde estás en todo momento, que es la idea de Presence. Solo se comparte con tu círculo y puedes pausarlo cuando quieras.',
    how: {
      android: 'Elige "Permitir todo el tiempo" en la pantalla que se abrirá.',
      ios: 'Elige "Cambiar a Permitir siempre" o, en Ajustes > Presence > Ubicación, "Siempre".',
    },
    ifDenied: 'Solo compartirás ubicación mientras tengas la app abierta.',
    requirement: 'required',
    platforms: BOTH,
  },
  location_precise: {
    id: 'location_precise',
    shortName: 'la ubicación exacta',
    title: 'Ubicación exacta',
    label: 'Ubicación exacta',
    what: 'Usa GPS en vez de una zona aproximada de varios kilómetros.',
    why: 'Para que el marcador esté donde realmente estás.',
    how: {
      android: 'Elige "Precisa" en la pantalla que se abrirá.',
      ios: 'En Ajustes > Presence > Ubicación, activa "Ubicación exacta".',
    },
    ifDenied: 'Tu círculo verá un círculo grande aproximado.',
    requirement: 'recommended',
    platforms: BOTH,
  },
  notifications: {
    id: 'notifications',
    shortName: 'las notificaciones',
    title: 'Avisos de mensajes',
    label: 'Avisos de mensajes',
    what: 'Permite que Presence te muestre notificaciones.',
    why: 'Para avisarte de mensajes nuevos y, en Android, mostrar el aviso fijo "Presence está activo" que el sistema exige para compartir ubicación en segundo plano.',
    ifDenied: 'No sabrás de mensajes nuevos hasta abrir la app.',
    requirement: 'recommended',
    platforms: BOTH,
  },
  battery: {
    id: 'battery',
    shortName: 'quitar la optimización de batería',
    title: 'Que Android no apague Presence',
    label: 'Optimización de batería',
    what: 'Excluye a Presence del ahorro de batería que cierra apps en segundo plano.',
    why: 'Sin esto, Android puede detener Presence a los pocos minutos y tu ubicación dejaría de actualizarse.',
    ifDenied: 'La ubicación puede dejar de actualizarse sin aviso.',
    requirement: 'recommended',
    platforms: ['android'],
  },
  background_refresh: {
    id: 'background_refresh',
    shortName: 'la actualización en segundo plano',
    title: 'Mantener Presence al día',
    label: 'Actualización en segundo plano',
    what: 'Ajuste de iOS que deja a las apps actualizarse en segundo plano.',
    why: 'Ayuda a que iOS no pause Presence. También recomienda no cerrar Presence deslizándola hacia arriba: si lo haces, iOS deja de enviar tu ubicación hasta que la abras.',
    how: {
      ios: 'Ajustes > General > Actualización en segundo plano: actívala y deja Presence encendido.',
    },
    ifDenied: 'Tu ubicación puede pausarse durante horas.',
    requirement: 'recommended',
    platforms: ['ios'],
  },
  activity: {
    id: 'activity',
    shortName: 'la actividad física',
    title: 'Saber si vas caminando o en carro',
    label: 'Reconocimiento de actividad',
    what: 'Detecta si estás quieto, caminando o en un vehículo.',
    why: 'Mostrar el estado a tu círculo y ahorrar batería cuando estás quieto.',
    ifDenied: 'Todo funciona igual, sin ese detalle.',
    requirement: 'optional',
    platforms: BOTH,
  },
};

/**
 * The phone's location switch is not a permission, but its texts live here with the rest
 * (docs/03, "Ubicación del teléfono apagada").
 */
export const LOCATION_SERVICES = {
  title: 'La ubicación del teléfono está apagada',
  body: 'Tu círculo no verá dónde estás hasta que la enciendas. Los chats siguen funcionando.',
  action: 'Encender ubicación',
  iosHint: 'En iPhone: Ajustes > Privacidad y seguridad > Localización.',
} as const;

/** Onboarding order (docs/03: "Los permisos se piden en el orden de la tabla"). */
export const PERMISSION_ORDER: readonly PermissionId[] = [
  'location_foreground',
  'location_background',
  'location_precise',
  'notifications',
  'battery',
  'background_refresh',
  'activity',
];

export function permissionsFor(platform: Platform): PermissionEntry[] {
  return PERMISSION_ORDER.map((id) => PERMISSIONS[id]).filter((p) =>
    p.platforms.includes(platform),
  );
}
