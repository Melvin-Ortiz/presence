-- Three people: Ana and Beto share the circle "Nosotros"; Eva is an outsider.
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'ana@example.com', '{"display_name":"Ana"}'),
  ('00000000-0000-0000-0000-00000000000b', 'beto@example.com', '{"display_name":"Beto"}'),
  ('00000000-0000-0000-0000-00000000000e', 'eva@example.com', '{}');

insert into public.circles (id, name, created_by) values
  ('10000000-0000-0000-0000-000000000001', 'Nosotros', '00000000-0000-0000-0000-00000000000a');
insert into public.circle_members (circle_id, user_id, role) values
  ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000a', 'admin'),
  ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000b', 'member');

insert into public.conversations (id, kind, circle_id, created_by) values
  ('20000000-0000-0000-0000-000000000001', 'circle', '10000000-0000-0000-0000-000000000001',
   '00000000-0000-0000-0000-00000000000a');
insert into public.conversation_members (conversation_id, user_id) values
  ('20000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000a'),
  ('20000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000b');

insert into public.messages (conversation_id, sender_id, body) values
  ('20000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000a', 'Hola');

insert into public.live_locations (user_id, lat, lng, recorded_at) values
  ('00000000-0000-0000-0000-00000000000a', 4.60, -74.08, now() - interval '1 minute'),
  ('00000000-0000-0000-0000-00000000000b', 4.61, -74.07, now() - interval '1 minute'),
  ('00000000-0000-0000-0000-00000000000e', 6.25, -75.56, now() - interval '1 minute');

insert into public.location_history (user_id, lat, lng, recorded_at) values
  ('00000000-0000-0000-0000-00000000000a', 4.60, -74.08, now() - interval '1 minute'),
  ('00000000-0000-0000-0000-00000000000b', 4.61, -74.07, now() - interval '1 minute');
