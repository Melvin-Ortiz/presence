-- Stickers in chats: a known-shaped id is accepted; anything else is refused.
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
create function pg_temp.send(conv uuid, payload jsonb) returns void language sql as $$
  insert into public.messages (conversation_id, sender_id, kind, payload)
  values (conv, '00000000-0000-0000-0000-00000000000a', 'sticker', payload);
$$;

begin;
create temp table t (conv uuid) on commit drop;
grant all on t to authenticated;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
insert into t (conv) select id from public.conversations where kind = 'circle' limit 1;

select pg_temp.send(conv, '{"sticker":"en-camino"}'::jsonb) from t;
select pg_temp.expect(exists (select 1 from public.messages where kind = 'sticker'),
  'a member can send a sticker') ;
select pg_temp.expect_error(format($$select pg_temp.send(%L, '{}'::jsonb)$$, conv),
  'a sticker needs its id') from t;
select pg_temp.expect_error(format($$select pg_temp.send(%L, '{"sticker":"../x"}'::jsonb)$$, conv),
  'a sticker id cannot be a path') from t;
select pg_temp.expect_error(format($$select pg_temp.send(%L, '{"sticker":7}'::jsonb)$$, conv),
  'a sticker id is a string') from t;
rollback;
