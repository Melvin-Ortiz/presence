// Preview: permission snapshot from the URL. Default: everything granted. `?perm=mixed`: a
// realistic first run (location yes, background pending, battery off) to render every state.
import { PERMISSION_ORDER } from '@/permissions/catalog';
import type { Snapshot } from '@/permissions/status';

export * from '@/permissions/system';

const MIXED: Snapshot = {
  location_foreground: 'granted',
  location_background: 'undetermined',
  location_precise: 'granted',
  notifications: 'undetermined',
  battery: 'denied',
  activity: 'granted',
};

export async function readSnapshot(): Promise<Snapshot> {
  const mixed = typeof window !== 'undefined' && window.location.search.includes('perm=mixed');
  if (mixed) return { ...MIXED };
  return Object.fromEntries(PERMISSION_ORDER.map((id) => [id, 'granted'])) as Snapshot;
}

export async function fixPermission(): Promise<void> {}
