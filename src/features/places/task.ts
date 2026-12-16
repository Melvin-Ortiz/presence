// Geofencing task for places (D35). Defined at module top level and imported from
// src/app/_layout.tsx, like the location task, so it exists when the OS wakes the app.
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';

import { sendAlert } from '@/features/alerts/outbox';
import { isPaused } from '@/location/pause';
import { cachedPause } from '@/location/upload';

import { cachedPlaces } from './api';
import { PLACES_TASK } from './config';
import { placeText, placeTransition } from './rules';
import { readPlaceState, writePlaceState } from './state';

type Event = { eventType: Location.GeofencingEventType; region: Location.LocationRegion };

TaskManager.defineTask<Event>(PLACES_TASK, async ({ data, error }) => {
  if (error || !data?.region?.identifier) return;
  try {
    const place = cachedPlaces().find((p) => p.id === data.region.identifier);
    if (!place) return;
    const event = data.eventType === Location.GeofencingEventType.Enter ? 'enter' : 'exit';
    const state = readPlaceState();
    const next = placeTransition(state[place.id], event, Date.now());
    state[place.id] = { side: next.side, noticeAt: next.noticeAt };
    writePlaceState(state);
    // Paused for everyone: nobody hears where I am, not even this.
    if (!next.notify || isPaused(cachedPause())) return;
    // Only the place's circle, and not while I am paused there (checked when it is sent).
    // Saved first: with no signal it goes out later, saying at what time it happened.
    await sendAlert({
      event: next.side === 'in' ? 'place_arrived' : 'place_left',
      target: { kind: 'circle', circleId: place.circle_id, onlyIfLive: true },
      text: placeText(place.name, next.side),
      extra: { place: place.name },
    });
  } catch {
    // Never throw from the task; a missed notice is better than a crash.
  }
});
