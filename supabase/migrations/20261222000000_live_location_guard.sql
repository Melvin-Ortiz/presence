-- A coarse or impossible fix no longer replaces a good live location (wrong-place bug, 12 dic:
-- a 500 m cell-tower fix moved a person hundreds of meters). Older app builds send any fix, so
-- the rule lives here too, not only in the app (src/location/batch.ts, pickBest).
--   1. Older than the stored one: ignored (as before).
--   2. Worse than 150 m while the stored fix is good and under 10 minutes old: ignored.
--   3. A jump that would need more than 250 km/h from a good fix under 10 minutes old, and the
--      new fix is not itself very precise (30 m): ignored as a bad reading.
-- After 10 minutes without a good fix, whatever arrives is shown: a rough position beats none.
create or replace function private.keep_newest_live_location() returns trigger
language plpgsql set search_path = '' as $$
declare
  gap_s double precision;
  meters double precision;
  old_good boolean := old.accuracy_m is null or old.accuracy_m <= 150;
begin
  if new.recorded_at <= old.recorded_at then
    return old;
  end if;
  gap_s := extract(epoch from new.recorded_at - old.recorded_at);
  if old_good and gap_s < 600 then
    if new.accuracy_m > 150 then
      return old;
    end if;
    meters := 6371000 * sqrt(
      power(radians(new.lat - old.lat), 2) +
      power(cos(radians((new.lat + old.lat) / 2)) * radians(new.lng - old.lng), 2));
    if coalesce(new.accuracy_m, 0) > 30 and meters / greatest(gap_s, 1) > 70 then
      return old;
    end if;
  end if;
  new.updated_at := now();
  return new;
end;
$$;
revoke all on function private.keep_newest_live_location() from public;
