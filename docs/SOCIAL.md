# Red social de Presence

Presence era una app de círculos cerrados: solo veías a quien entraba con un código. Esta parte suma amistades, mensajes privados, búsqueda, perfiles y moderación **sin cambiar cómo funcionan los círculos ni los códigos de invitación**.

Se entrega en cuatro fases, una PR por fase:

| Fase | Contenido | Migración |
|---|---|---|
| 1 | Amistades, privacidad social, bloqueos, invitar amigos a círculos, presencia | `20261211000000_social_friends.sql` |
| 2 | Mensajes privados, solicitudes de mensaje y política de mensajes | `20261212000000_social_messages.sql` |
| 3 | Nombre de usuario, biografía, búsqueda y perfiles con visibilidad | (fase 3) |
| 4 | Denuncias, cola de moderación, sanciones, apelaciones y filtros | (fase 4) |

Este documento se amplía con cada fase.

## Principios

1. **La base de datos decide.** Toda regla (quién puede pedir amistad, escribir o verte) está en RLS y en funciones `security definer`. La app solo muestra lo que la base ya permite.
2. **Privado por defecto.** No apareces en búsquedas, tu perfil solo lo ven tus amigos y solo te escriben tus amigos, hasta que cambies los ajustes.
3. **Un bloqueo lo corta todo.** Borra la amistad y las invitaciones entre ambos. Impide solicitudes, mensajes y búsquedas, y oculta la ubicación aunque compartan un círculo. Dura hasta que lo quites.
4. **Nada de correo ni teléfono.** Ninguna consulta de otra persona devuelve datos de `auth.users`.
5. **Sin errores que delaten.** Si alguien te bloqueó, su perfil responde igual que una cuenta inexistente (`not_found`) y su relación contigo se lee como `none`.

## Fase 1: amistades

### Modelo

- `friendships`: una fila por pareja (índice único sobre `least/greatest`). Estados `pending`, `accepted` y `rejected`. Se lee solo si eres una de las dos partes; se escribe solo con RPC.
- `privacy_settings`: una fila por persona, creada con el perfil.
  - `request_policy`: `everyone`, `friends_of_friends` o `nobody`. Por defecto `everyone`.
  - `message_policy`: `everyone`, `friends` o `nobody`. Por defecto `friends` (se aplica en la fase 2).
  - `show_presence`: por defecto activado.
  - `discoverable`: por defecto desactivado (fase 3).
  - `profile_visibility`: `public`, `friends` o `private`. Por defecto `friends` (fase 3).
- `blocks`: quién bloqueó a quién. Cada persona ve solo sus propios bloqueos, nunca quién la bloqueó.
- `circle_requests`: invitación de un admin a un amigo para entrar a su círculo. No comparte nada hasta que se acepta.
- `profiles.last_seen_at`: la escribe `touch_presence()` como mucho una vez cada 2 minutos.

### Reglas de las solicitudes

| Caso | Resultado |
|---|---|
| A sí mismo | `self_request` |
| Ya son amigos | `already_friends` |
| Hay un bloqueo en cualquier sentido | `not_found` (no se distingue de una cuenta inexistente) |
| El destinatario no acepta solicitudes de esa persona | `requests_closed` |
| Te rechazó hace menos de 7 días | `cooldown` |
| Más de 30 solicitudes en 24 horas | `daily_limit` |
| Más de 100 solicitudes pendientes enviadas | `too_many_pending` |
| Repetir una solicitud pendiente | Devuelve la misma, sin duplicar ni volver a avisar |
| Ambos se envían solicitud | La segunda acepta la primera |

"Amigos de amigos" acepta a quien tenga al menos un amigo en común o comparta un círculo contigo.

Un bloqueo de pareja con `pg_advisory_xact_lock` evita duplicados cuando las dos personas pulsan a la vez.

### Presencia

`list_friends()` devuelve `last_seen_at` solo si **las dos** personas tienen `show_presence` activado. Si lo apagas, tampoco ves la de los demás. La app muestra "En línea" (menos de 5 minutos), "Activo hace 12 min", "Activo ayer" o "Activo el 3 dic".

### Círculos con amigos

- `create_circle_with_friends(name, members[])` crea el círculo e invita a los amigos elegidos.
- `invite_friends_to_circle(circle, members[])`: solo para admins, solo amigos, como mucho 50 a la vez. No duplica invitaciones ni invita a quien ya es miembro.
- `respond_circle_request(request, accept)`: aceptar une al círculo y a su chat, igual que un código.
- Salir de un círculo y expulsar miembros siguen como antes (`leave_circle` y la acción de admin).

### Avisos

La app llama a la Edge Function `notify-social` después de cada RPC con aviso. Igual que `notify-message`, marca la fila con `*_notified_at` (así cada evento avisa una sola vez), comprueba que el evento tenga menos de 10 minutos y publica en el tema ntfy privado del destinatario.

| Evento | Texto | Abre |
|---|---|---|
| `friend_request` | "Ana quiere ser tu amigo" | `presence://friends` |
| `friend_accepted` | "Ana aceptó tu solicitud" | `presence://friends` |
| `circle_request` | "Ana te invitó a «Casa»" | `presence://friends` |

Dentro de la app, el mapa muestra un botón "Amigos" con el número de solicitudes e invitaciones pendientes, actualizado en tiempo real.

### Tiempo real

La app escucha solo INSERT y UPDATE de `friendships` y `circle_requests` filtrados por tu id. Los DELETE no se escuchan porque Supabase no los filtra con RLS (ver [04-modelo-de-datos.md](04-modelo-de-datos.md)). Una solicitud cancelada se refleja al volver a la pantalla o a la app.

### Limpieza diaria

`private.purge_old_data()` borra además:
- el registro de solicitudes de más de un día;
- los rechazos de más de 7 días (termina la espera y se puede volver a pedir);
- las invitaciones a círculos de más de 30 días.

### Datos y cuenta

- "Descargar mis datos" incluye ajustes de privacidad, amistades, bloqueos e invitaciones a círculos recibidas.
- Borrar la cuenta borra en cascada amistades, bloqueos, ajustes e invitaciones.

### Pantallas

| Ruta | Contenido |
|---|---|
| `/friends` | Amigos (en línea primero) y Solicitudes (invitaciones a círculos, recibidas y enviadas) |
| `/friends/add` | Personas de tus círculos que aún no son amigos |
| `/people/[id]` | Perfil con la acción que corresponde a la relación, círculos en común, eliminar y bloquear |
| `/settings/social` | Quién puede enviarte solicitudes, mostrar actividad y personas bloqueadas |
| `/settings/blocked` | Personas bloqueadas, con "Desbloquear" |
| `/circles/invite-friends` | Invitar amigos a un círculo y ver las invitaciones pendientes |

Cada pantalla tiene estados de carga (esqueleto), vacío (ilustración y acción) y error (reintentar).

### Pruebas

- SQL: `supabase/tests/9a_social_friends_test.sql` (aislamiento entre usuarios, límites, esperas, bloqueos, ubicación oculta, invitaciones a círculos, borrado de cuenta y limpieza).
- Unidad: `src/features/friends/model.test.ts` (etiquetas de presencia, orden, acciones por relación) y `src/features/friends/social-rules.test.ts` (textos y ventana de los avisos).

## Fase 2: mensajes privados

### Qué hacen las apps de referencia (diciembre de 2026)

- **Signal**: los mensajes de desconocidos llegan como *solicitud de mensaje*. Se ve el nombre y la foto, y se puede aceptar, eliminar o bloquear. Quien escribe no sabe si lo leíste hasta que aceptas. En mayo de 2026 sumó avisos para detectar perfiles falsos en solicitudes ([Signal](https://signal.org/blog/message-requests), [Digital Trends](https://www.digitaltrends.com/phones/signal-messenger-wants-to-protect-you-from-phishing-with-these-new-in-app-changes/)).
- **WhatsApp**: en enero de 2026 lanzó "Ajustes estrictos de la cuenta", que bloquea los archivos de desconocidos y silencia sus llamadas ([MacRumors](https://www.macrumors.com/2026/01/28/whatsapp-launches-strict-account-settings/)).
- **Instagram / Messenger**: bandeja aparte para solicitudes, y responder acepta.

### Lo que adoptamos

| Práctica | En Presence |
|---|---|
| Solicitud de mensaje con aceptar / eliminar / bloquear | Barra en el chat en lugar del cuadro de texto |
| Bandeja aparte | Fila "Solicitudes de mensaje" en Chats y pantalla `/chats/requests` |
| Sin confirmación de lectura hasta aceptar | La app no marca leído un chat con una solicitud sin responder |
| Nada de archivos de desconocidos | Una solicitud solo admite texto: sin fotos, notas de voz ni ubicación. Lo aplica la base de datos |
| Límite anti-spam | Como mucho 3 mensajes hasta que acepten, y 20 solicitudes nuevas al día |
| Rechazo silencioso | Quien escribió ve "No puedes escribir en este chat", igual que un chat cerrado, y no puede abrir otra solicitud |
| El bloqueo no se revela | Quien está bloqueado ve el chat cerrado y el perfil como inexistente. Solo quien bloqueó ve "Desbloquear" |
| Aviso sin contenido | El aviso dice "Fran te envió una solicitud de mensaje", sin el texto, y solo con el primer mensaje |

### Quién puede escribirte (`message_policy`)

| Ajuste | Pantalla | Quién te escribe por privado |
|---|---|---|
| `friends` (por defecto) | Conocidos | Tus amigos y quienes comparten un círculo contigo |
| `everyone` | Todos | Lo anterior, y cualquier otra persona como solicitud |
| `nobody` | Nadie | Nadie. Los chats de círculo y de grupo siguen igual |

En todos los casos, un bloqueo en cualquier sentido corta los mensajes directos.

### Reglas en la base de datos

- `private.message_permission(remitente, destinatario)` devuelve `blocked`, `closed`, `allowed` o `request`.
- `private.can_post(chat, yo, tipo)` se evalúa en la política `messages_insert`. Ningún cliente puede saltársela.
- `conversations.request_state` (`pending`, `accepted` o `declined`) y `request_by` marcan las solicitudes. Responder acepta (trigger `messages_after_insert_accept_request`).
- `get_or_create_direct(other)` abre el chat existente o crea uno nuevo, normal o como solicitud. Errores:
  - `not_found` si no existe o hay un bloqueo;
  - `messages_closed`;
  - `daily_limit`.
- `respond_message_request(chat, accept)`: aceptar, o eliminar (sale de tu lista).
- `direct_chat_status(chat)`: lo que la pantalla del chat necesita para el cuadro de texto.
- `create_group` admite amigos además de compañeros de círculo, y nunca a alguien con un bloqueo de por medio.
- Un chat 1:1 entre amigos sigue aunque dejen de compartir círculo. Al quitar la amistad, si tampoco comparten círculo, ambos salen del chat. El historial se conserva por si vuelven a ser amigos.
- `profiles_select` deja ver nombre y foto de quien comparte un chat directo contigo, para saber quién te escribe.

### Pruebas

- SQL: `supabase/tests/9b_social_messages_test.sql`. Cubre:
  - políticas `friends`, `everyone` y `nobody`;
  - amigos sin círculo;
  - límite de 3 mensajes y solo texto en solicitudes;
  - aceptar respondiendo, y eliminar;
  - rechazo silencioso, bloqueos en ambos sentidos y grupos;
  - salir del círculo sin perder el chat de un amigo;
  - límite diario.
- Unidad: `src/features/chat/requests.test.ts`, `people.test.ts` (amigos en "Nuevo chat") y `notify-rules.test.ts`.

## Fase 3: búsqueda y perfiles

### Qué hacen las apps de referencia (diciembre de 2026)

- **Instagram**: `@usuario` de hasta 30 caracteres con letras, números, puntos y guiones bajos, sin puntos al inicio, al final ni seguidos. Limita la frecuencia con la que se cambia ([Later](https://later.com/blog/instagram-usernames/), [Linktree](https://linktr.ee/blog/how-to-change-instagram-handle)).
- **Signal y WhatsApp**: buscarte es opcional. Signal usa nombres de usuario que no revelan tu teléfono.
- **OWASP**: un nombre de usuario público no se puede ocultar, así que la defensa es limitar la frecuencia de las consultas y no devolver datos de más ([OWASP WSTG, enumeración de cuentas](https://wiki.owasp.org/index.php/Testing_for_Account_Enumeration_and_Guessable_User_Account_(OTG-IDENT-004)), [OWASP Credential Stuffing Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Credential_Stuffing_Prevention_Cheat_Sheet.html)).
- **PostgreSQL `pg_trgm`**: índices GIN `gin_trgm_ops` para búsquedas por parecido y por prefijo, sin servicios externos ([documentación](https://www.postgresql.org/docs/current/pgtrgm.html)).

### Lo que adoptamos

| Práctica | En Presence |
|---|---|
| `@usuario` único | 3-24 caracteres: minúsculas, números, `.` y `_`. Sin punto al inicio, al final ni `..`. Nombres reservados (`admin`, `soporte`, `presence`…) |
| Cambio limitado | Un cambio cada 14 días |
| Buscarte es opcional | `discoverable` está apagado por defecto. Solo lo activan personas adultas con perfil no privado |
| Protección de menores | Quien tiene menos de 18 años nunca aparece en búsquedas ni recibe solicitudes de mensaje de desconocidos. Sus ajustes `public` y `everyone` pasan a `friends`. Entre 18 y 19 años (año de nacimiento sin fecha exacta) se trata como menor por prudencia |
| El año de nacimiento no se cambia | Una vez guardado queda fijo, para que nadie lo baje o suba a su favor |
| Búsqueda tolerante | Sin acentos ni mayúsculas (`unaccent`), con `@` opcional, por prefijo y por parecido (`pg_trgm`) |
| Anti-enumeración | 30 búsquedas por minuto y 500 al día, comprobaciones de `@usuario` incluidas. Mínimo 2 letras y 5 páginas de 20 resultados como máximo. Nunca devuelve correo ni teléfono |
| Perfil por niveles | `get_profile` muestra foto y bio solo a amigos, compañeros de círculo o si el perfil es público. Un perfil privado o un bloqueo responde `not_found`, igual que una cuenta inexistente |

### Quién ve tu perfil (`profile_visibility`)

| Ajuste | Pantalla | Qué ve alguien sin relación contigo |
|---|---|---|
| `public` | Todos | Nombre, `@usuario`, foto y bio |
| `friends` (por defecto) | Conocidos | Nombre y `@usuario`. Foto y bio solo para conocidos |
| `private` | Privado | Nada: no apareces en búsquedas y tu perfil "no existe" |

### Reglas en la base de datos

- `profiles.username`, `username_changed_at`, `bio` (1-160) y `birth_year`. Trigger `profiles_before_update_social` (formato, reservados, 14 días, año fijo, recorte de la bio).
- Trigger `privacy_settings_minor_guard`: `search_requires_adult` si alguien no adulto intenta activar `discoverable`.
- `username_status(name)`: `available`, `taken`, `reserved`, `invalid` o `mine`, con límite de frecuencia.
- `search_people(query, page)` y `get_profile(target)`: `security definer`, solo para `authenticated`.
- `private.search_log` registra cada consulta para el límite y se purga a diario.

### Pantallas

- **Agregar amigos**: un solo buscador. Primero tus círculos y, con 2 letras o más, "En Presence" con quienes activaron la búsqueda.
- **Perfil de otra persona**: `@usuario`, bio, amigos en común y "Escribir" si su ajuste de mensajes lo permite.
- **Editar perfil**: `@usuario` con disponibilidad en vivo, "Sobre ti" y año de nacimiento.
- **Privacidad social**: "Quién ve tu perfil" y "Aparecer en búsquedas", con el motivo cuando no se puede activar.

### Pruebas

- SQL: `supabase/tests/9c_social_profiles_test.sql`. Cubre formato y unicidad de `@usuario`, cooldown, bio, año fijo, menores, búsqueda (prefijo, acentos, `@`, paginación, exclusiones), visibilidad del perfil, bloqueos y límite de frecuencia.
- Unidad: `src/features/profile/handle.test.ts` y `src/features/friends/profile-privacy.test.ts`.

## Fase 4: moderación

El proceso para el equipo (prioridades, escalera de medidas, menores, apelaciones) está en [MODERACION.md](MODERACION.md).

### Qué hacen las apps de referencia y la regulación (diciembre de 2026)

- **WhatsApp**: "Reportar" y "Reportar y bloquear". Al reportar se envían los últimos 5 mensajes del chat, y nadie sabe quién reportó ([WhatsApp FAQ](https://faq.whatsapp.com/1142481766359885/?cms_platform=iphone)).
- **Discord**: se reporta un mensaje concreto desde su menú, eligiendo el tipo de abuso ([Discord](https://discord.com/safety/360044103651-reporting-abusive-behavior-to-discord)).
- **Ley de Servicios Digitales de la UE (DSA)**: no aplica hoy a Presence, pero marca el estándar:
  - toda medida debe ir con una "declaración de motivos" que cite la norma y dé una vía de apelación;
  - la Comisión insiste en reportes fáciles, lenguaje claro y plazos de revisión ([RPC sobre los hallazgos de la Comisión](https://www.rpclegal.com/snapshots/technology-digital/winter-2025/commission-presses-platforms-on-appeals-notice-and-action-and-transparency-under-dsa/), [Comisión Europea, transparencia DSA](https://digital-strategy.ec.europa.eu/en/policies/dsa-brings-transparency)).
- **Menores**: las normas de Signal, WhatsApp e Instagram priorizan los reportes de riesgo para menores. En República Dominicana se denuncian ante el DICAT (Policía Nacional) o la PEDATEC (Procuraduría), bajo la Ley 53-07 ([Policía Nacional](https://www.policianacional.gob.do/unas-cuatro-mil-personas-han-sido-sometidas-por-delito-informatico-desde-creacion-del-dicat/?print=pdf), [Acento](https://acento.com.do/actualidad/procurador-para-delitos-de-alta-tecnologia-llama-a-denunciar-casos-de-extorsion-8952817.html)).

### Lo que adoptamos

| Práctica | En Presence |
|---|---|
| Reportar desde el mensaje o el perfil | "Reportar" al mantener pulsado un mensaje ajeno y en el perfil, con la opción de bloquear a la vez |
| Contexto sin abrir los chats | Un reporte de mensaje guarda los últimos 5 mensajes de esa persona en ese chat, solo texto. El equipo no tiene acceso general a los chats |
| Anonimato de quien reporta | Nunca se revela. La persona sancionada ve la norma y el motivo, no el reporte |
| Cola por gravedad | Primero el riesgo para menores; dentro de cada nivel, quien acumula más personas que lo reportan |
| Declaración de motivos | Cada medida guarda la norma incumplida y un mensaje obligatorio para la persona |
| Apelación | Una vez en 30 días. La decide otra persona del equipo cuando hay más de una |
| Auditoría | Registro de solo inserción con cada paso del equipo, incluido abrir un reporte |
| Transparencia para quien reporta | "Recibido", "En revisión", "Tomamos medidas" o "Sin infracción" en Avisos y reportes |
| Filtros automáticos | Ráfagas, el mismo texto a muchos chats y enlaces en solicitudes de mensaje |
| Minimización | Las pruebas se vacían a los 90 días del cierre, y el reporte se borra al año |

### Reglas en la base de datos (`20261214000000_social_moderation.sql`)

- Tablas:
  - `reports`: quien reporta solo ve las suyas y sin escribir;
  - `moderation_actions`, `appeals` y `account_restrictions`: esta última solo la ve su dueño;
  - privadas: `private.moderators`, `private.moderation_audit` y `private.report_log`.
- RPC para todos: `report_user`, `my_reports`, `my_moderation_notices` (sin notas internas), `appeal_action` y `am_i_moderator`.
- RPC para moderadores (`private.require_moderator`): `mod_list_reports`, `mod_get_report`, `mod_set_report_status`, `mod_take_action`, `mod_revert_action`, `mod_list_appeals` y `mod_decide_appeal`.
- Las restricciones se recalculan siempre desde las medidas vivas (`private.recompute_restrictions`), así revertir o ganar una apelación las levanta al instante.
- Efectos:
  - `can_post` deja escribir en el chat de círculo a quien está silenciado, pero no a quien está suspendido;
  - un trigger impide crear chats y solicitudes a quien está silenciado;
  - `search_people` oculta a quien está suspendido.
- **Arreglo de privacidad**: el año de nacimiento pasó de `profiles` a `profile_private`, que solo ve su dueño. En `profiles` lo podían leer los compañeros de círculo, y el tiempo real lo enviaba con cada cambio de perfil.

### Pantallas

- **Reportar** (`/report`): motivo, detalles, "Bloquear a…" y confirmación ("No le diremos quién reportó"). Con `?circle=` reporta un círculo: sin opción de bloquear, y se envía solo el nombre y el tamaño.
- **Avisos y reportes** (`/settings/notices`):
  - aviso de restricción;
  - avisos con norma, motivo, duración y "Apelar";
  - tus reportes con su estado;
  - enlace a las Normas.
- **Moderación** (`/admin`, solo moderadores):
  - cola con las pestañas Nuevos, Revisión, Cerrados y Apelaciones;
  - detalle con las pruebas, las medidas, la duración, la norma, el mensaje para la persona y la nota interna.
- Chat: si la cuenta está restringida, el cuadro de texto muestra hasta cuándo y lleva a los avisos.
- Avisos push por ntfy: "Hay un aviso sobre tu cuenta", sin motivo ni nombre del moderador.

### Pruebas

- SQL: `supabase/tests/9d_social_moderation_test.sql`. Cubre:
  - reportes, pruebas, duplicados y permisos;
  - cola por prioridad;
  - silencio (chat privado no, círculo sí, sin solicitudes);
  - avisos, apelación y reversión;
  - eliminar mensaje, suspensión permanente y auditoría;
  - filtros de spam;
  - año de nacimiento privado.
- Unidad: `src/features/moderation/model.test.ts`, `social-rules.test.ts` (aviso push) y `legal.test.ts`.
