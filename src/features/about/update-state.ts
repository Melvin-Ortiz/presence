// State of the "Actualizaciones" card, from the real update service (expo-updates, EAS Update).
// Only over-the-air updates can be detected from inside the app: a new APK/IPA is announced by
// whoever distributes it (docs/06), so the card never claims more than it can know.

export type UpdateStatus =
  | 'idle' // nothing checked by hand yet in this visit
  | 'checking'
  | 'upToDate'
  | 'available' // a compatible update exists on the server
  | 'downloading'
  | 'ready' // downloaded; applies on restart
  | 'offline'
  | 'error'
  | 'disabled'; // development build: no update service

export type UpdateTone = 'ok' | 'primary' | 'warn' | 'danger' | 'muted';

export type UpdateView = {
  badge: string;
  tone: UpdateTone;
  message: string;
  action: { label: string; kind: 'check' | 'download' | 'install' | 'retry' } | null;
  busy: boolean;
};

export function updateView(status: UpdateStatus, version?: string | null): UpdateView {
  switch (status) {
    case 'checking':
      return {
        badge: 'Comprobando',
        tone: 'muted',
        message: 'Buscando actualizaciones…',
        action: { label: 'Buscando…', kind: 'check' },
        busy: true,
      };
    case 'upToDate':
      return {
        badge: 'Estás al día',
        tone: 'ok',
        message: 'Presence está actualizado.',
        action: { label: 'Buscar de nuevo', kind: 'check' },
        busy: false,
      };
    case 'available':
      return {
        badge: 'Nueva versión',
        tone: 'primary',
        message: version ? `Hay una nueva versión: ${version}.` : 'Hay una nueva versión.',
        action: { label: 'Ver actualización', kind: 'download' },
        busy: false,
      };
    case 'downloading':
      return {
        badge: 'Nueva versión',
        tone: 'primary',
        message: 'Descargando la actualización…',
        action: { label: 'Descargando…', kind: 'download' },
        busy: true,
      };
    case 'ready':
      return {
        badge: 'Lista',
        tone: 'ok',
        message: 'La actualización está descargada. Se aplica al reiniciar la app.',
        action: { label: 'Reiniciar e instalar', kind: 'install' },
        busy: false,
      };
    case 'offline':
      return {
        badge: 'Sin conexión',
        tone: 'warn',
        message: 'No hay conexión. Comprueba tu internet e inténtalo de nuevo.',
        action: { label: 'Reintentar', kind: 'retry' },
        busy: false,
      };
    case 'error':
      return {
        badge: 'Error',
        tone: 'danger',
        message: 'No pudimos comprobar si hay actualizaciones.',
        action: { label: 'Reintentar', kind: 'retry' },
        busy: false,
      };
    case 'disabled':
      return {
        badge: 'Desarrollo',
        tone: 'muted',
        message: 'Esta compilación no recibe actualizaciones automáticas.',
        action: null,
        busy: false,
      };
    case 'idle':
      return {
        badge: 'Automáticas',
        tone: 'primary',
        message: 'Se comprueban solas al abrir la app y cada 30 minutos.',
        action: { label: 'Buscar actualizaciones', kind: 'check' },
        busy: false,
      };
  }
}

const LAST_CHECK_KEY = 'presence.update_last_check.v1';
type KeyValue = Pick<Storage, 'getItem' | 'setItem'>;

function store(): KeyValue | null {
  return typeof localStorage === 'undefined' ? null : localStorage;
}

export function saveLastCheck(at: Date, s = store()): void {
  s?.setItem(LAST_CHECK_KEY, String(at.getTime()));
}

/** Latest known check: the one saved here or the one the update service reports. */
export function lastCheck(fromService: Date | null | undefined, s = store()): Date | null {
  const saved = Number(s?.getItem(LAST_CHECK_KEY) ?? 0) || 0;
  const service = fromService?.getTime() ?? 0;
  const max = Math.max(saved, service);
  return max > 0 ? new Date(max) : null;
}

/** "hoy, 16:20", "ayer, 09:05" or "3 dic, 18:40". */
export function formatCheckTime(at: Date, now: Date = new Date()): string {
  const hhmm = `${String(at.getHours()).padStart(2, '0')}:${String(at.getMinutes()).padStart(2, '0')}`;
  const day = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diff = Math.round((day(now) - day(at)) / 86_400_000);
  if (diff === 0) return `hoy, ${hhmm}`;
  if (diff === 1) return `ayer, ${hhmm}`;
  const months = [
    'ene',
    'feb',
    'mar',
    'abr',
    'may',
    'jun',
    'jul',
    'ago',
    'sep',
    'oct',
    'nov',
    'dic',
  ];
  return `${at.getDate()} ${months[at.getMonth()]}, ${hhmm}`;
}
