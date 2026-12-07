// Background location settings (docs/02-arquitectura.md, "Flujo de ubicación").
export const LOCATION_TASK = 'PRESENCE_LOCATION_TASK';

// Android foreground-service notification (docs/03-permisos.md, "Textos del sistema").
export const SERVICE_NOTIFICATION = {
  title: 'Presence está activo',
  body: 'Compartiendo tu ubicación con tu círculo',
} as const;

/** A location older than this is shown as "Sin actualizar" (gray marker). */
export const STALE_AFTER_MS = 15 * 60 * 1000;

/** Offline queue cap: ~8 h of points at one per minute. Oldest are dropped first. */
export const QUEUE_LIMIT = 500;
