// Background location task. Defined at module top level and imported from src/app/_layout.tsx
// so it exists even when the OS wakes the app without UI (CONTRIBUTING.md, "Reglas de la app").
import type { LocationObject } from 'expo-location';
import * as TaskManager from 'expo-task-manager';

import { LOCATION_TASK } from './config';
import { refreshSharingOptions, setMoving } from './service';
import { currentlyMoving, handleBatch } from './upload';

TaskManager.defineTask<{ locations: LocationObject[] }>(LOCATION_TASK, async ({ data, error }) => {
  if (error || !data?.locations?.length) return;
  try {
    await handleBatch(data.locations);
    // A fix every second on the move, slower when still (src/location/motion.ts).
    await setMoving(currentlyMoving());
    // Switches to battery saver by itself when the battery runs low (and back when charging).
    await refreshSharingOptions();
  } catch {
    // Never throw from the task: the locations are already queued and will be retried.
  }
});
