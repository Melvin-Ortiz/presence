// Location messages with a meaning of their own (D35): SOS, "Ya llegué", low battery and the
// arrival or departure at a saved place. They go to circle chats as location messages with
// payload.event, so the chat, its notifications and its history need nothing new.
// No React here: the background tasks use it too.
import * as Location from 'expo-location';

import { supabase } from '@/lib/supabase';

import type { LocationEvent } from '../../../supabase/functions/_shared/notify-rules';

export type { LocationEvent };

type Point = { lat: number; lng: number; accuracy_m: number | null };

/** A fresh fix, or the last known one when the GPS takes too long (an SOS cannot wait). */
export async function currentPoint(timeoutMs = 8_000): Promise<Point | null> {
  const fg = await Location.getForegroundPermissionsAsync();
  if (!fg.granted) return null;
  const fresh = Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }).catch(
    () => null,
  );
  const late = new Promise<null>((resolve) => setTimeout(() => resolve(null), timeoutMs));
  const pos =
    (await Promise.race([fresh, late])) ??
    (await Location.getLastKnownPositionAsync().catch(() => null));
  if (!pos) return null;
  const a = pos.coords.accuracy;
  return {
    lat: pos.coords.latitude,
    lng: pos.coords.longitude,
    accuracy_m: a != null && a >= 0 ? a : null,
  };
}

/** The chat of each circle I am in (RLS returns only mine). */
export async function circleChats(): Promise<{ id: string; circle_id: string }[]> {
  const { data, error } = await supabase
    .from('conversations')
    .select('id, circle_id')
    .eq('kind', 'circle');
  if (error) throw error;
  return (data ?? []).filter((c): c is { id: string; circle_id: string } => !!c.circle_id);
}

/**
 * Posts one event message per chat and asks for its notification. With a point it is a location
 * message (SOS, "Ya llegué"); with a text it carries no coordinates (low battery, places).
 * Returns how many went out.
 */
export async function sendEvent(
  senderId: string,
  conversationIds: readonly string[],
  event: LocationEvent,
  content: { point: Point } | { text: string },
  extra: { place?: string; battery?: number } = {},
): Promise<number> {
  if (conversationIds.length === 0) return 0;
  const rows = conversationIds.map((conversation_id) =>
    'point' in content
      ? {
          conversation_id,
          sender_id: senderId,
          kind: 'location',
          payload: { ...content.point, event, ...extra },
        }
      : {
          conversation_id,
          sender_id: senderId,
          kind: 'text',
          body: content.text,
          payload: { event, ...extra },
        },
  );
  const { data, error } = await supabase.from('messages').insert(rows).select('id');
  if (error) throw error;
  await Promise.allSettled(
    (data ?? []).map((m) =>
      supabase.functions.invoke('notify-message', { method: 'POST', body: { message_id: m.id } }),
    ),
  );
  return data?.length ?? 0;
}

/** Circle chats where I am sharing (no pause for that circle): automatic notices go only there. */
export async function liveCircleChats(userId: string, now = new Date()): Promise<string[]> {
  const [chats, members] = await Promise.all([
    circleChats(),
    supabase.from('circle_members').select('circle_id, sharing_paused_until').eq('user_id', userId),
  ]);
  if (members.error) throw members.error;
  const paused = new Set(
    (members.data ?? [])
      .filter((m) => {
        const u = m.sharing_paused_until;
        return u === 'infinity' || (u != null && new Date(u).getTime() > now.getTime());
      })
      .map((m) => m.circle_id),
  );
  return chats.filter((c) => !paused.has(c.circle_id)).map((c) => c.id);
}
