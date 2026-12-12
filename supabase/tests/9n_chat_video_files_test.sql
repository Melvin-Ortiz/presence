-- Videos and documents in chats: validated payloads, paths stay inside their chat.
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
create function pg_temp.send(conv uuid, kind text, payload jsonb) returns void
language sql as $$
  insert into public.messages (conversation_id, sender_id, kind, payload)
  values (conv, '00000000-0000-0000-0000-00000000000a', kind, payload);
$$;

begin;
create temp table t (conv uuid) on commit drop;
grant all on t to authenticated;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
insert into t (conv) select id from public.conversations where kind = 'circle' limit 1;

select pg_temp.send(conv, 'video', jsonb_build_object(
  'path', conv::text || '/00000000-0000-0000-0000-00000000000a-1.mp4',
  'duration_ms', 12000, 'width', 720, 'height', 1280)) from t;
select pg_temp.expect(exists (select 1 from public.messages where kind = 'video'),
  'a member can send a video');
select pg_temp.send(conv, 'file', jsonb_build_object(
  'path', conv::text || '/00000000-0000-0000-0000-00000000000a-2.pdf',
  'name', 'Horario.pdf', 'size', 120000, 'mime', 'application/pdf')) from t;
select pg_temp.expect(exists (select 1 from public.messages where kind = 'file'),
  'a member can send a document');

select pg_temp.expect_error(format($$select pg_temp.send(%L, 'video', %L::jsonb)$$, conv,
  jsonb_build_object('path', conv::text || '/00000000-0000-0000-0000-00000000000a-3.mp4')),
  'a video needs its length') from t;
select pg_temp.expect_error(format($$select pg_temp.send(%L, 'video', %L::jsonb)$$, conv,
  jsonb_build_object('path', conv::text || '/00000000-0000-0000-0000-00000000000a-4.mp4',
                     'duration_ms', 300001)),
  'a video lasts at most 5 minutes') from t;
select pg_temp.expect_error(format($$select pg_temp.send(%L, 'file', %L::jsonb)$$, conv,
  jsonb_build_object('path', conv::text || '/00000000-0000-0000-0000-00000000000a-5.pdf',
                     'name', '', 'size', 10)),
  'a document needs a name') from t;
select pg_temp.expect_error(format($$select pg_temp.send(%L, 'file', %L::jsonb)$$, conv,
  jsonb_build_object('path', conv::text || '/00000000-0000-0000-0000-00000000000a-6.pdf',
                     'name', 'a.pdf', 'size', 26214401)),
  'a document weighs at most 25 MB') from t;
select pg_temp.expect_error(format($$select pg_temp.send(%L, 'file', %L::jsonb)$$, conv,
  jsonb_build_object('path', conv::text || '/00000000-0000-0000-0000-00000000000b-7.pdf',
                     'name', 'a.pdf', 'size', 10)),
  'a document must be named after its sender') from t;

reset role;
select pg_temp.expect(
  (select file_size_limit = 26214400 and 'video/mp4' = any(allowed_mime_types)
     and 'application/pdf' = any(allowed_mime_types)
   from storage.buckets where id = 'chat-media'),
  'the bucket takes videos and documents up to 25 MB');
rollback;
