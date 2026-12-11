# 4. Modelo de datos (Supabase / Postgres)

## Diagrama

```
auth.users 1─1 profiles
profiles  1─N circle_members N─1 circles
circles   1─N circle_invites
profiles  1─1 live_locations
profiles  1─N location_history
circles   1─1 conversations (kind = 'circle')
conversations 1─N conversation_members N─1 profiles
conversations 1─N messages
profiles  1─1 notification_settings
```

## Tablas

| Tabla | Propósito | Columnas clave |
|---|---|---|
| `profiles` | Datos públicos de cada usuario | `id` (= auth.users.id), `display_name`, `avatar_url`, `avatar_emoji` (v2, máx. 16), `status_text` (v2, 1-60 caracteres o null), `color`, `sharing_paused_until` (null = compartiendo; `'infinity'` = pausa indefinida), `permission_status` jsonb, `username` (fase 3 social, único, 3-24), `username_changed_at`, `bio` (1-160), `created_at`. El año de nacimiento está en `profile_private` |
| `circles` | Grupos que comparten ubicación | `id`, `name`, `created_by`, `created_at` |
| `circle_members` | Quién está en cada círculo | `circle_id`, `user_id`, `role` (`admin`/`member`), `joined_at`. PK (`circle_id`, `user_id`) |
| `circle_invites` | Códigos de invitación | `id`, `circle_id`, `code` (6 caracteres, único), `created_by`, `expires_at`, `used_by`, `used_at` |
| `live_locations` | Última ubicación de cada usuario (una fila) | `user_id` PK, `lat`, `lng`, `accuracy_m`, `speed_mps`, `heading`, `battery_level` (0-1), `is_charging`, `activity`, `recorded_at`, `updated_at` |
| `location_history` | Puntos de los últimos 7 días | `id` bigserial, `user_id`, `lat`, `lng`, `accuracy_m`, `recorded_at`. Único (`user_id`, `recorded_at`) desde la fase 3: un reintento no duplica puntos |
| `conversations` | Chats | `id`, `kind` (`direct`/`group`/`circle`), `circle_id` (si `circle`), `title`, `created_by`, `created_at`, `last_message_at` |
| `conversation_members` | Participantes | `conversation_id`, `user_id`, `last_read_at`, `muted`. PK compuesta |
| `messages` | Mensajes | `id` uuid, `conversation_id`, `sender_id`, `kind` (`text`/`location`/`image`), `body`, `payload` jsonb (lat/lng, o `path`/`width`/`height` de una foto), `reply_to` (v2: mensaje citado del mismo chat), `created_at`, `edited_at`, `deleted_at`. Índice (`conversation_id`, `created_at desc`) |
| `message_reactions` | Reacciones con emoji (v2) | `message_id`, `user_id`, `emoji` (1-16), `created_at`. PK (`message_id`, `user_id`, `emoji`) |
| `notification_settings` | Tema privado de ntfy de cada persona (secreto: solo su dueño lo lee) | `user_id` PK, `ntfy_topic` (`presence-` + UUID aleatorio, único), `updated_at` |
| `legal_acceptances` | Aceptación de los documentos legales (`src/legal/documents.ts`) | PK (`user_id`, `document`, `version`), `accepted_at` (hora del servidor, la fija un trigger). Se registra al crear la cuenta (`raw_user_meta_data.legal`, trigger `on_auth_user_legal`) y cuando la app pide aceptar una versión nueva |
| `privacy_settings` | Ajustes sociales de cada persona (red social, fase 1) | `user_id` PK, `request_policy` (`everyone`/`friends_of_friends`/`nobody`), `message_policy` (`everyone`/`friends`/`nobody`), `show_presence`, `discoverable` (false), `profile_visibility` (`public`/`friends`/`private`), `updated_at` |
| `friendships` | Solicitudes y amistades | `id`, `requester_id`, `addressee_id`, `status` (`pending`/`accepted`/`rejected`), `created_at`, `responded_at`, `request_notified_at`, `accept_notified_at`. Único por pareja (`least`, `greatest`) |
| `blocks` | Bloqueos | PK (`blocker_id`, `blocked_id`), `created_at`. Cada persona lee solo los suyos |
| `circle_requests` | Invitación de un admin a un amigo para entrar a un círculo | `id`, `circle_id`, `user_id`, `invited_by`, `created_at`, `notified_at`. Único (`circle_id`, `user_id`) |

## SQL de referencia (primera migración)

```sql
-- Perfiles
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 40),
  avatar_url text,
  color text not null default '#4F46E5',
  sharing_paused_until timestamptz,
  permission_status jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create table public.circles (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 40),
  created_by uuid not null references public.profiles on delete cascade,
  created_at timestamptz not null default now()
);

create table public.circle_members (
  circle_id uuid references public.circles on delete cascade,
  user_id uuid references public.profiles on delete cascade,
  role text not null default 'member' check (role in ('admin','member')),
  joined_at timestamptz not null default now(),
  primary key (circle_id, user_id)
);

create table public.circle_invites (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.circles on delete cascade,
  code text not null unique,
  created_by uuid not null references public.profiles on delete cascade,
  expires_at timestamptz not null default now() + interval '48 hours',
  used_by uuid references public.profiles on delete set null,
  used_at timestamptz
);

create table public.live_locations (
  user_id uuid primary key references public.profiles on delete cascade,
  lat double precision not null,
  lng double precision not null,
  accuracy_m real,
  speed_mps real,
  heading real,
  battery_level real check (battery_level between 0 and 1),
  is_charging boolean,
  activity text,
  recorded_at timestamptz not null,
  updated_at timestamptz not null default now()
);

create table public.location_history (
  id bigserial primary key,
  user_id uuid not null references public.profiles on delete cascade,
  lat double precision not null,
  lng double precision not null,
  accuracy_m real,
  recorded_at timestamptz not null
);
alter table public.location_history
  add constraint location_history_user_recorded_key unique (user_id, recorded_at); -- fase 3

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('direct','group','circle')),
  circle_id uuid unique references public.circles on delete cascade,
  title text,
  created_by uuid references public.profiles on delete set null,
  created_at timestamptz not null default now(),
  last_message_at timestamptz
);

create table public.conversation_members (
  conversation_id uuid references public.conversations on delete cascade,
  user_id uuid references public.profiles on delete cascade,
  last_read_at timestamptz,
  muted boolean not null default false,
  primary key (conversation_id, user_id)
);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations on delete cascade,
  sender_id uuid not null references public.profiles on delete cascade,
  kind text not null default 'text' check (kind in ('text','location','image')),
  body text check (char_length(body) <= 4000),
  payload jsonb,
  created_at timestamptz not null default now(),
  edited_at timestamptz,
  deleted_at timestamptz
);
create index on public.messages (conversation_id, created_at desc);

create table public.notification_settings (
  user_id uuid primary key references public.profiles on delete cascade,
  ntfy_topic text not null unique default ('presence-' || gen_random_uuid()::text),
  updated_at timestamptz not null default now()
);

-- Nunca reemplazar una ubicación más nueva por una más vieja (también en el servidor)
create function public.keep_newest_live_location() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.recorded_at <= old.recorded_at then
    return old;
  end if;
  new.updated_at := now();
  return new;
end;
$$;
create trigger live_locations_keep_newest before update on public.live_locations
  for each row execute function public.keep_newest_live_location();

-- Funciones auxiliares (security definer evita recursión en RLS).
-- En la migración real viven en el esquema `private` (no expuesto por la API de datos),
-- con `search_path = ''`; se añade `private.is_circle_admin` y `private.is_sharing`.
create function public.is_circle_member(c uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from circle_members where circle_id = c and user_id = auth.uid());
$$;

create function public.shares_circle_with(other uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from circle_members a join circle_members b using (circle_id)
    where a.user_id = auth.uid() and b.user_id = other
  );
$$;

create function public.is_conversation_member(c uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from conversation_members where conversation_id = c and user_id = auth.uid());
$$;
```

## Políticas RLS (resumen obligatorio)

Activar `alter table … enable row level security` en todas.

| Tabla | SELECT | INSERT / UPDATE / DELETE |
|---|---|---|
| `profiles` | propio o `shares_circle_with(id)` | solo el propio |
| `circles` | `is_circle_member(id)` | insert: autenticado (`created_by = auth.uid()`); update/delete: admin |
| `circle_members` | `is_circle_member(circle_id)` | vía RPC `join_circle(code)` y `create_circle(name)`; delete: uno mismo o admin |
| `circle_invites` | admin del círculo | insert: admin; canje solo por RPC |
| `live_locations` | propio, o `shares_circle_with(user_id)` **y** el dueño no está en pausa (`sharing_paused_until is null or < now()`) | solo el propio (`user_id = auth.uid()`) |
| `location_history` | **solo propio** (la v1 no muestra rutas; mínimo privilegio) | insert solo propio; sin update; delete solo propio |
| `conversations` | `is_conversation_member(id)` | vía RPC `get_or_create_direct(other)` y `create_group(title, members[])` |
| `conversation_members` | `is_conversation_member(conversation_id)` | update solo propia fila (`last_read_at`, `muted`) |
| `messages` | `is_conversation_member(conversation_id)` | insert: `sender_id = auth.uid()` y miembro; update/delete: solo autor |
| `message_reactions` | quien ve el mensaje (`can_see_message`) | insert: solo propias y en chats donde estás; delete: solo propias; sin update |
| `notification_settings` | solo propio | solo propio (se crea con el perfil en `on_auth_user_created`) |
| `legal_acceptances` | solo propio | insertar solo propio (sin `accepted_at`); nunca actualizar ni borrar; se borra con la cuenta |

### Detalles de la migración inicial (fase 0)
- `conversation_members`: el cliente solo puede actualizar las columnas `last_read_at` y `muted` (permisos por columna).
- `messages`: el cliente solo puede actualizar `body`, `payload`, `edited_at` y `deleted_at`; nunca `sender_id` ni `conversation_id`.
- `messages` eliminados: al marcar `deleted_at`, un trigger borra `body` y `payload` (texto, coordenadas o ruta del archivo) y pone la hora del servidor. Un mensaje eliminado ya no se puede editar ni restaurar.
- El rol `anon` no tiene acceso a ninguna tabla.
- La política de pausa está pendiente de la decisión del dueño (ver pregunta 1 en [09-decisiones.md](09-decisiones.md)); hoy oculta la ubicación.
- Pruebas: `supabase/tests/` corre la migración en un Postgres local con un sustituto mínimo de Supabase (roles, `auth.users`, `auth.uid()`), sin Docker. CI lo ejecuta con un contenedor `postgres:16`.

### Auditoría posterior al rediseño (`20261209000000_hardening.sql`)

- Índices en las claves foráneas que no tenían (`circles.created_by`, `circle_invites.created_by` y `used_by`, `conversations.created_by`, `messages.reply_to`) y en `location_history.recorded_at` para la purga diaria. Sin ellos, borrar una cuenta o un mensaje recorría la tabla entera.
- Las políticas de lectura comprueban la membresía con conjuntos calculados una vez por consulta (`private.my_circles()`, `private.my_conversations()`, `private.my_circle_mates()`), no con una función por fila. Misma visibilidad, menos trabajo por consulta.
- `create_group` admite hasta 50 personas (`too_many_members`).
- Un mensaje de ubicación debe traer `lat` y `lng` numéricos y en rango (`invalid_location`).
- Nadie tiene `execute` sobre las funciones de trigger.

## RPC (funciones SQL `security definer`)

Implementadas en la fase 1 (`20261207010000_circles_and_avatars.sql`): `create_circle`, `create_invite`, `join_circle` y `leave_circle`. Detalles:
- `join_circle` normaliza el código (mayúsculas, sin espacios) y, si la persona ya es miembro, no gasta el código.
- Los círculos solo se crean con `create_circle` (se quitó la política de inserción directa).
- Trigger `circle_members_after_delete` (salir, expulsar o borrar cuenta): quita también la membresía del chat del círculo, asciende a admin al miembro más antiguo si no queda ninguno y borra el círculo cuando queda vacío.
- `circles.created_by` pasa a `on delete set null`: borrar la cuenta de quien creó el círculo **no** borra el círculo para los demás (con `cascade` sí lo borraba).

- `create_circle(name text) returns uuid`: crea círculo, agrega al creador como admin, crea su conversación `circle` y la membresía.
- `create_invite(circle uuid) returns text`: genera código de 6 caracteres sin ambiguos (sin 0/O/1/I).
- `join_circle(code text) returns uuid`: valida caducidad y uso, agrega miembro al círculo y a la conversación del círculo.
- `leave_circle(circle uuid)`: elimina membresías del círculo y de su conversación.
- `get_or_create_direct(other uuid) returns uuid`: desde la red social (fase 2) admite amigos, compañeros de círculo y solicitudes de mensaje (ver [SOCIAL.md](SOCIAL.md)); devuelve el chat 1:1 existente o lo crea.
- `create_group(title text, members uuid[]) returns uuid`: todos deben compartir círculo con el creador.

Implementadas en la fase 4 (`20261207030000_chats.sql`):
- `conversations.direct_key` (único, `uuidMenor:uuidMayor`): un solo chat 1:1 por pareja, aunque las dos personas lo abran a la vez.
- `get_or_create_direct(other)`: rechaza a uno mismo y a quien no comparte círculo; vuelve a añadir a ambos si habían salido.
- `create_group(title, members)` y `leave_group(conversation)` (solo grupos manuales; el chat del círculo se deja saliendo del círculo).
- `list_conversations()` (`security invoker`, aplica RLS): lista con último mensaje, número de no leídos y nombres de los miembros.
- `rotate_ntfy_topic()`: nuevo tema secreto si el anterior se filtró.
- `messages.notified_at`: lo marca solo la Edge Function (el cliente no tiene permiso de columna), así cada mensaje avisa una vez.
- Restricción `messages_content_check`: texto no vacío, o ubicación con `lat` y `lng` (v2: o foto con `path`).
- Trigger `circle_members_after_delete_directs`: si dos personas dejan de compartir círculo, ambas salen de su chat 1:1.

### Límite de intentos con códigos de invitación (`20261209010000_join_throttle.sql`)

- Unirse a un círculo da acceso a ubicaciones en vivo, y un código tiene 31⁶ combinaciones. Por eso `join_circle` cuenta los códigos fallidos de cada cuenta en `private.join_attempts`.
- Con 10 fallos en 15 minutos, `join_circle` rechaza cualquier código (incluso uno válido) con `too_many_attempts` hasta que pase la ventana.
- Un código incorrecto, usado o caducado devuelve `null` en vez de lanzar `invalid_invite`, porque un error desharía el registro del intento. La app convierte ese `null` en el mismo mensaje.
- `private.purge_old_data()` borra también los intentos de más de un día.

### Red social, fase 1 (`20261211000000_social_friends.sql`)

Diseño completo en [SOCIAL.md](SOCIAL.md). Resumen:
- Solo RPC escriben: `send_friend_request`, `respond_friend_request`, `cancel_friend_request`, `remove_friend`, `block_user`, `unblock_user`, `touch_presence`, `invite_friends_to_circle`, `create_circle_with_friends`, `respond_circle_request`, `cancel_circle_request`.
- Lecturas: `relationship_with`, `list_friends`, `list_friend_requests`, `list_blocked`, `list_circle_requests`.
- `profiles_select` permite además leer el perfil de tus amigos.
- `live_locations_select` excluye a quien tenga un bloqueo contigo, aunque compartan círculo.
- Límites: 30 solicitudes al día (`private.friend_request_log`), 100 pendientes, 7 días de espera tras un rechazo.

### Red social, fase 2 (`20261212000000_social_messages.sql`)

- `conversations.request_state` (`pending`, `accepted` o `declined`) y `request_by`: solicitudes de mensaje en chats 1:1.
- `messages_insert` exige además `private.can_post(...)`: bloqueos, `message_policy`, y para las solicitudes solo texto y 3 mensajes como máximo.
- Nuevas RPC `respond_message_request` y `direct_chat_status`. Cambian `get_or_create_direct` y `create_group` (amigos) y `list_conversations` (devuelve el estado de la solicitud).
- `private.message_request_log`: 20 solicitudes nuevas al día. Se purga a diario.

### Telemetría (`20261215000000_telemetry.sql`, docs/PLAN-DE-EVENTOS.md)

- `privacy_settings.analytics_enabled` y `crash_reports_enabled`: los dos consentimientos. La analítica está siempre apagada para menores.
- `app_events`: eventos de uso de la lista cerrada `private.event_catalog`. Solo se escriben con `track_events()`, y nadie los lee desde la API.
- `client_errors` y `private.error_groups`: errores sin datos personales y su agrupación por huella. Se escriben con `report_errors()`, también sin sesión.
- `private.active_days`, `private.event_quota` y `private.metrics_daily`: retención, límites y totales diarios.
- `feature_flags`: flags y experimentos, que se evalúan con `my_flags()`.
- `private.admins`: quién ve `admin_metrics()`.
- `private.ops_config`: el tema de ntfy para alertas, solo en producción.
- Tareas programadas: `presence-alerts` cada 10 min y `presence-digest` cada día.
- Purga: eventos y errores a los 90 días, días activos a los 400 días.

### Red social, fase 4 (`20261214000000_social_moderation.sql`)

- `profile_private` (`user_id`, `birth_year`): solo la ve su dueño. Sustituye a `profiles.birth_year`.
- `reports`: motivo, comentario, pruebas (hasta 5 mensajes de texto), prioridad, estado (`new`, `in_review`, `resolved`) y resultado.
- `moderation_actions` (`warn`, `mute`, `suspend`, `ban`, `remove_content`) con la norma, el mensaje para la persona, la nota interna y la fecha de fin. `appeals`: una por medida.
- `account_restrictions`: `muted_until` y `suspended_until` (`infinity` = permanente), derivados de las medidas vivas.
- Privadas: `moderators`, `moderation_audit` (solo inserción) y `report_log`.
- `can_post` y los triggers `conversations_guard_restricted`, `friendships_guard_restricted` y `messages_spam_filter` aplican las restricciones y los filtros de spam.
- Purga: pruebas a los 90 días del cierre, reportes al año y auditoría a los 2 años.

### Red social, fase 3 (`20261213000000_social_profiles.sql`)

- Extensiones `pg_trgm` y `unaccent` en el esquema `extensions`. `private.fold(t)` quita acentos y mayúsculas.
- `profiles` gana `username`, `username_changed_at`, `bio` y `birth_year`, con índices de trigramas sobre `username` y el nombre.
- Triggers `profiles_before_update_social`, `profiles_after_birth_year` y `privacy_settings_minor_guard` (protección de menores).
- `private.message_permission` nunca devuelve `request` hacia menores.
- Nuevas RPC `username_status`, `search_people` y `get_profile`. Límite de 30 consultas por minuto y 500 al día en `private.search_log`, que se purga a diario.

## Triggers y tareas

- `on_auth_user_created`: crea `profiles` con `display_name` de los metadatos del registro y su fila en `notification_settings`.
- `messages_before_insert`: el servidor pone `created_at = clock_timestamp()` (nadie puede antedatar mensajes) y limpia `notified_at`.
- `messages_after_insert`: actualiza `conversations.last_message_at` y el `last_read_at` del autor. **No** llama a `notify-message`: lo hace la app del autor (ver [09-decisiones.md](09-decisiones.md), D18), así no hace falta `pg_net` ni guardar secretos en la base.
- `pg_cron` diario (fase 5, `20261207040000_purge.sql`): a las 04:17 UTC ejecuta `private.purge_old_data()`, que borra el historial de más de 7 días y las invitaciones caducadas hace más de un día. La migración solo programa la tarea si `pg_cron` existe (en la base de pruebas local no está); la función se prueba directamente.

> Disponibilidad de `pg_cron` y `pg_net` en el plan Free: comprobar en la fase 0 (Database > Extensions). `notify-message` ya no depende de `pg_net` (D18). Si faltara `pg_cron`, usar una tarea programada de GitHub Actions (Linux, gratis) que llame a una Edge Function de purga.

## Realtime

- Publicación `supabase_realtime` incluye `live_locations`, `messages`, `conversation_members`, desde la fase 3 `profiles` (para ver pausas y "Ubicación limitada" al momento) y, con la red social, `friendships` y `circle_requests`.
- Los cambios llegan filtrados por RLS. **Solo se escuchan INSERT y UPDATE**: Supabase no filtra con RLS los eventos DELETE, que revelarían ids de personas ajenas al círculo.
- Suscribir por canal:
  - `map:<circle_id>` → `postgres_changes` INSERT/UPDATE en `live_locations` (sin filtro de columna; RLS limita) y UPDATE en `profiles`.
  - `chat:<conversation_id>` → `postgres_changes` INSERT y UPDATE (borrado suave) en `messages` con `filter: conversation_id=eq.<id>`, INSERT en `message_reactions` (RLS limita; la app ignora reacciones a mensajes que no tiene en pantalla), más Broadcast `typing` y `unreact` (quitar una reacción, porque los DELETE no se escuchan) y Presence.

## Storage

- Bucket `avatars` (público de lectura, escritura solo en `avatars/<auth.uid()>/…`; máximo 2 MB; JPEG, PNG o WebP). La URL es pública pero impredecible (incluye el id del usuario y una marca de tiempo).
- Bucket `exports` (privado, sin políticas para clientes): copia JSON de "Descargar mis datos" en `exports/<user id>/`, escrita por la Edge Function `export-data` con la service role; la app abre una URL firmada de 1 hora. Una copia por persona; `delete-account` la borra.
- Bucket `chat-media` privado (v2, bloque 7; máximo 5 MB; JPEG, PNG o WebP). Ruta `<conversation_id>/<user_id>-<marca de tiempo>.<ext>`. Leer y subir: solo miembros de esa conversación; el archivo debe llevar el id de quien lo sube, y solo esa persona puede borrarlo. La app muestra las fotos con URL firmadas de 1 hora.
