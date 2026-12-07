// Preview: every permission granted, so screens show their normal state.
import { PERMISSION_ORDER } from '@/permissions/catalog';
import type { Snapshot } from '@/permissions/status';

export * from '@/permissions/system';

export async function readSnapshot(): Promise<Snapshot> {
  return Object.fromEntries(PERMISSION_ORDER.map((id) => [id, 'granted'])) as Snapshot;
}
