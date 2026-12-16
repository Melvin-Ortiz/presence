// Geofencing task for places (D35). Defined at module top level and imported from
// src/app/_layout.tsx, like the location task, so it exists when the OS wakes the app.
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';

import { liveCircleChats, sendEvent, circleChats } from '@/features/alerts/send';
import { supabase } from '@/lib/supabase';
import { isPaused } from '@/location/pause';
import { cachedPause } from '@/location/upload';

import { cachedPlaces } from './api';
import { PLACES_TASK } from './config';
import { placeText, placeTransition, type Side } from './rules';

type Event = { eventType: Location.GeofencingEventType; region: Location.LocationRegion };

const STATE_KEY = 'presence.places_state.v1';

function readState(): Record<string, { side: Side; noticeAt: number | null }> {
  try {
    const parsed = JSON.parse(localStorage.getItem(STATE_KEY) ?? '{}');
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

TaskManager.defineTask<Event>(PLACES_TASK, async ({ data, error }) => {
  if (error || !data?.region?.identifier) return;
  try {
    const place = cachedPlaces().find((p) => p.id === data.region.identifier);
    if (!place) return;
    const event = data.eventType === Location.GeofencingEventType.Enter ? 'enter' : 'exit';
    const state = readState();
    const next = placeTransition(state[place.id], event, Date.now());
    state[place.id] = { side: next.side, noticeAt: next.noticeAt };
    localStorage.setItem(STATE_KEY, JSON.stringify(state));
    // Paused for everyone: nobody hears where I am, not even this.
    if (!next.notify || isPaused(cachedPause())) return;
    const { data: session } = await supabase.auth.getSession();
    const userId = session.session?.user.id;
    if (!userId) return;
    // Only the place's circle, and not while I am paused there.
    const live = new Set(await liveCircleChats(userId));
    const chat = (await circleChats()).find(
      (c) => c.circle_id === place.circle_id && live.has(c.id),
    );
    if (!chat) return;
    await sendEvent(
      userId,
      [chat.id],
      next.side === 'in' ? 'place_arrived' : 'place_left',
      { text: placeText(place.name, next.side) },
      { place: place.name },
    );
  } catch {
    // Never throw from the task; a missed notice is better than a crash.
  }
});
