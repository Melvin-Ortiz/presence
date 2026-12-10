-- Voice notes: kind 'audio' with a validated payload; media paths stay inside their chat.
create function pg_temp.act_as(u uuid) returns void language plpgsql as $$
begin
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claim.sub', u::text, true);
end;
$$;
create function pg_temp.expect(cond boolean, msg text) returns void language plpgsql as $$
begin
  if cond is distinct from true then raise exception 'FAIL: %', msg; end if;
  raise notice 'ok - %', msg;
end;
$$;
create function pg_temp.expect_error(stmt text, msg text) returns void language plpgsql as $$
begin
  execute stmt;
  raise exception 'FAIL: % (no error raised)', msg;
exception when others then
  if sqlerrm like 'FAIL:%' then raise; end if;
  raise notice 'ok - % (%)', msg, sqlerrm;
end;
$$;
create function pg_temp.send(conv uuid, payload jsonb, kind text default 'audio') returns void
language sql as $$
  insert into public.messages (conversation_id, sender_id, kind, payload)
  values (conv, '00000000-0000-0000-0000-00000000000a', kind, payload);
$$;

begin;
create temp table t (conv uuid, other uuid) on commit drop;
grant all on t to authenticated;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
insert into t (conv) select id from public.conversations where kind = 'circle' limit 1;
update t set other = public.get_or_create_direct('00000000-0000-0000-0000-00000000000b');

select pg_temp.send(conv, jsonb_build_object(
  'path', conv::text || '/00000000-0000-0000-0000-00000000000a-1.m4a',
  'duration_ms', 4200, 'waveform', '[0, 12, 55, 100, 30]'::jsonb)) from t;
select pg_temp.expect(
  exists (select 1 from public.messages where kind = 'audio' and (payload ->> 'duration_ms')::int = 4200),
  'a member can send a voice note');

select pg_temp.expect_error(format($$select pg_temp.send(%L, %L::jsonb)$$, conv,
  jsonb_build_object('path', conv::text || '/00000000-0000-0000-0000-00000000000a-2.m4a')), 
  'a voice note needs its length') from t;
select pg_temp.expect_error(format($$select pg_temp.send(%L, %L::jsonb)$$, conv,
  jsonb_build_object('path', conv::text || '/00000000-0000-0000-0000-00000000000a-3.m4a', 'duration_ms', 600001)),
  'a voice note lasts at most 10 minutes') from t;
select pg_temp.expect_error(format($$select pg_temp.send(%L, %L::jsonb)$$, conv,
  jsonb_build_object('path', conv::text || '/00000000-0000-0000-0000-00000000000a-4.m4a', 'duration_ms', '900')),
  'the length must be a number') from t;
select pg_temp.expect_error(format($$select pg_temp.send(%L, %L::jsonb)$$, conv,
  jsonb_build_object('path', conv::text || '/00000000-0000-0000-0000-00000000000a-5.m4a', 'duration_ms', 900,
                     'waveform', '[10, 101]'::jsonb)),
  'waveform bars go from 0 to 100') from t;
select pg_temp.expect_error(format($$select pg_temp.send(%L, %L::jsonb)$$, conv,
  jsonb_build_object('path', other::text || '/00000000-0000-0000-0000-00000000000a-6.m4a', 'duration_ms', 900)),
  'a voice note cannot point into another chat') from t;
select pg_temp.expect_error(format($$select pg_temp.send(%L, %L::jsonb)$$, conv,
  jsonb_build_object('path', conv::text || '/00000000-0000-0000-0000-00000000000b-7.m4a', 'duration_ms', 900)),
  'a voice note must be named after its sender') from t;
select pg_temp.expect_error(format($$select pg_temp.send(%L, %L::jsonb, 'image')$$, conv,
  jsonb_build_object('path', other::text || '/00000000-0000-0000-0000-00000000000a-8.jpg')),
  'a photo cannot point into another chat') from t;
rollback;

select pg_temp.expect(
  (select 'audio/mp4' = any (allowed_mime_types) from storage.buckets where id = 'chat-media'),
  'the chat-media bucket accepts m4a voice notes');
