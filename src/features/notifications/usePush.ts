import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { refreshPush } from './push';
import { routeFromUrl } from './push-model';

// A tapped notification is opened once, even if the layout renders again.
let lastOpened: string | null = null;

/**
 * Direct push: keeps this phone's token fresh (on start and each time the app returns to the
 * front) and opens the right screen when a notification is tapped, including from a cold start.
 */
export function usePush(userId: string) {
  useEffect(() => {
    void refreshPush(userId);
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') void refreshPush(userId);
    });
    return () => sub.remove();
  }, [userId]);

  const response = Notifications.useLastNotificationResponse();
  useEffect(() => {
    if (!response) return;
    const id = response.notification.request.identifier;
    if (id === lastOpened) return;
    const route = routeFromUrl(response.notification.request.content.data?.url);
    if (!route) return;
    lastOpened = id;
    // The stack is already mounted here (this runs inside the signed-in layout).
    router.push(route as never);
    Notifications.clearLastNotificationResponse();
  }, [response]);
}
