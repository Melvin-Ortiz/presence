-- Presence: phase 3 (background location and live map).

-- The app retries a batch after a network error. One row per (person, instant) makes the retry
-- harmless: the client inserts with ON CONFLICT DO NOTHING. Replaces the plain index.
drop index public.location_history_user_recorded_idx;
alter table public.location_history
  add constraint location_history_user_recorded_key unique (user_id, recorded_at);

-- Circle-mates see pauses and "Ubicación limitada" change live. RLS on profiles still applies to
-- Realtime, so nobody receives changes of people outside their circles.
alter publication supabase_realtime add table public.profiles;
