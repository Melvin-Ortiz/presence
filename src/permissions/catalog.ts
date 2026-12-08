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
    label: 'Ubicación',
    what: 'Para mostrarte en el mapa con la app abierta.',
    why: 'Para ponerte en el mapa y que las personas de tu círculo te vean.',
    ifDenied: 'No aparecerás en el mapa. Los chats siguen funcionando.',
    requirement: 'required',
    platforms: BOTH,
  },
  location_background: {
    id: 'location_background',
    shortName: 'la ubicación todo el tiempo',
    title: 'Seguir conectados aunque cierres la app',
    label: 'Ubicación siempre',
    what: 'Para compartir tu ubicación con la app cerrada.',
    why: 'Así tu círculo te ve siempre. Solo ellos, y puedes pausar cuando quieras.',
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
    label: 'Batería sin límites',
    what: 'Evita que el ahorro de batería cierre Presence.',
    why: 'Sin esto, Android puede detener Presence y tu ubicación dejaría de actualizarse.',
    ifDenied: 'La ubicación puede dejar de actualizarse sin aviso.',
    requirement: 'recommended',
    platforms: ['android'],
  },
  background_refresh: {
    id: 'background_refresh',
    shortName: 'la actualización en segundo plano',
    title: 'Mantener Presence al día',
    label: 'Actualizar en 2.º plano',
    what: 'Ajuste de iOS que deja a las apps actualizarse en segundo plano.',
    why: 'Evita que iOS pause Presence. No la cierres deslizando hacia arriba: dejaría de enviar tu ubicación.',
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
    label: 'Actividad física',
    what: 'Detecta si estás quieto, caminando o en un vehículo.',
    why: 'Para mostrar tu estado y ahorrar batería.',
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
  body: 'Tu círculo no te verá hasta que la enciendas.',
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
