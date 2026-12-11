// The tracking plan (docs/PLAN-DE-EVENTOS.md). Mirrors private.event_catalog in
// supabase/migrations/20261215000000_telemetry.sql: the server drops any event or property
// not listed there, and a test keeps both lists equal.
//
// Rules: object_action in snake_case; properties are short codes, counts or booleans.
// Never message text, names, emails, phone numbers, places or coordinates.

export const EVENT_PROPS = {
  app_opened: ['cold'],
  session_started: [],
  signup_completed: [],
  onboarding_completed: ['skipped'],
  profile_completed: ['has_photo', 'has_username'],
  circle_created: ['from_friends', 'members'],
  circle_joined: ['method'],
  invite_created: [],
  invite_shared: ['channel'],
  location_sharing_started: ['mode'],
  location_sharing_paused: ['minutes'],
  map_viewed: ['members'],
  chat_opened: ['chat_kind'],
  message_sent: ['kind', 'chat_kind'],
  friend_request_sent: ['source'],
  friend_request_accepted: [],
  search_performed: ['results'],
  profile_viewed: ['relationship'],
  report_submitted: ['reason', 'with_message'],
  user_blocked: [],
  help_article_viewed: ['slug'],
  notification_opened: ['type'],
  setting_changed: ['setting', 'value'],
  data_export_requested: [],
  account_deletion_started: [],
  experiment_exposure: ['flag', 'variant'],
  perf_app_start: ['ms', 'cold'],
  perf_screen_load: ['screen', 'ms'],
  realtime_status: ['channel', 'status', 'down_ms'],
} as const satisfies Record<string, readonly string[]>;

export type EventName = keyof typeof EVENT_PROPS;
export type PropValue = string | number | boolean;
export type EventProps<N extends EventName> = Partial<
  Record<(typeof EVENT_PROPS)[N][number], PropValue>
>;

/** Keeps the catalogued properties, as scalars, strings cut to 40 characters (the server
 * drops longer ones). */
export function cleanProps<N extends EventName>(
  name: N,
  props: Record<string, unknown> | undefined,
): Record<string, PropValue> {
  const allowed: readonly string[] = EVENT_PROPS[name];
  const out: Record<string, PropValue> = {};
  for (const [k, v] of Object.entries(props ?? {})) {
    if (!allowed.includes(k)) continue;
    if (typeof v === 'number' && Number.isFinite(v)) out[k] = Math.round(v * 100) / 100;
    else if (typeof v === 'boolean') out[k] = v;
    else if (typeof v === 'string' && v.length <= 40) out[k] = v;
  }
  return out;
}

/** Counts in buckets, so a number never singles someone out ("0", "1", "2-5", "6-20", "21+"). */
export function bucket(n: number): string {
  if (n <= 0) return '0';
  if (n === 1) return '1';
  if (n <= 5) return '2-5';
  if (n <= 20) return '6-20';
  return '21+';
}
