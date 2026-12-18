# Plan de eventos, errores y métricas

Cómo mide Presence lo que pasa después del lanzamiento. Sirve para:

- mejorar la app y hacerla crecer;
- detectar fallos antes que los usuarios.

Todo vive en nuestro proyecto de Supabase:

- no hay SDK de terceros, cuentas nuevas ni costo;
- tampoco se envían datos a empresas de analítica.

Migración: `supabase/migrations/20261215000000_telemetry.sql`. Cliente: `src/lib/telemetry/`.

## Por qué no Sentry ni PostHog

Las reglas del proyecto son gratis, sin tarjeta y sin claves en el repositorio.

Sentry (plan Developer: 5.000 errores al mes, una persona) y PostHog tienen planes gratuitos. Aun así, piden:

- crear cuentas nuevas;
- añadir SDK nativos, que obligan a recompilar la app;
- enviar datos de nuestros usuarios a terceros.

Lo que necesitamos cabe en Supabase y en ntfy, que ya usamos:

- eventos con lista cerrada;
- errores agrupados con alertas;
- flags y experimentos;
- panel interno.

Esto también mantiene la promesa de la app: «sin SDK ajenos».

Si algún día se quiere Sentry, `captureError()` es el único punto que habría que cambiar.

## Reglas del plan

1. **Nombre `objeto_acción` en snake_case y en inglés** (`message_sent`, `circle_created`). Es la convención de Segment, Amplitude y Mixpanel, que piden una sola forma y no mezclar estilos.
2. **Los valores variables van en propiedades, no en el nombre**: `message_sent {kind: 'voice'}` y no `voice_message_sent`.
3. **Lista cerrada en la base de datos** (`private.event_catalog`):
   - un evento o una propiedad que no esté en la lista se descarta en el servidor;
   - `src/lib/telemetry/catalog.ts` es la copia del cliente, y una prueba exige que las dos sean iguales.
4. **Nunca contenido ni datos personales**: ni texto de mensajes, nombres, correos, teléfonos, lugares, coordenadas ni búsquedas.
   - Las propiedades son códigos cortos (≤ 40 caracteres), números o sí/no.
   - Los conteos van en tramos (`0`, `1`, `2-5`, `6-20`, `21+`).
5. **Dueño del plan**: quien añade un evento lo añade en los dos catálogos y en la tabla de abajo, en la misma PR.

## Eventos

| Evento | Propiedades | Cuándo |
|---|---|---|
| `app_opened` | `cold` | La app pasa a primer plano |
| `session_started` | — | Primera apertura tras 30 min sin uso |
| `signup_completed` | — | Cuenta creada |
| `onboarding_completed` | `skipped` | Termina la bienvenida |
| `profile_completed` | `has_photo`, `has_username` | Guarda el perfil (reservado) |
| `circle_created` | `from_friends`, `members` (tramo) | Crea un círculo |
| `circle_joined` | `method` (`code`) | Entra con un código |
| `invite_created` | — | Genera un código |
| `invite_shared` | `channel` | Comparte el código (reservado) |
| `location_sharing_started` / `_paused` | `mode`, `minutes` | Reanuda o pausa la ubicación |
| `map_viewed` | `members` | Abre el mapa |
| `chat_opened` | `chat_kind` (`circle`, `direct`, `group`) | Abre un chat |
| `message_sent` | `kind` (`text`, `photo`, `audio`, `location`) | Envía un mensaje |
| `friend_request_sent` / `_accepted` | `source` | Amistades |
| `search_performed` | `results` (tramo) | Busca personas (primera página) |
| `profile_viewed` | `relationship` | Abre un perfil ajeno |
| `report_submitted` | `reason`, `with_message` | Envía un reporte |
| `user_blocked` | — | Bloquea a alguien |
| `help_article_viewed` | `slug` | Lee un artículo (reservado para P5) |
| `notification_opened` | `type` | Abre la app desde un aviso (reservado) |
| `setting_changed` | `setting`, `value` | Cambia un ajuste (reservado) |
| `data_export_requested` | — | Pide sus datos |
| `account_deletion_started` | — | Empieza a borrar la cuenta |
| `experiment_exposure` | `flag`, `variant` | Ve una variante (una vez por sesión) |
| `perf_app_start` | `ms`, `cold` | Del arranque del JS a la primera pantalla |
| `perf_screen_load` | `screen`, `ms` | Del montaje a los datos en pantalla (`map`, `chat`) |
| `realtime_status` | `channel`, `status`, `down_ms` | Caída (`CHANNEL_ERROR`, `TIMED_OUT`) y vuelta (`RECOVERED`) |

«Reservado»: está en el catálogo, pero aún no se envía desde ninguna pantalla. Se conecta cuando exista la función (por ejemplo, el centro de ayuda de P5).

### Métricas que salen de las tablas, no de eventos

Algunas cifras se calculan con las tablas de la app y no con los eventos:

- registros (`profiles`);
- círculos (`circle_members`);
- ubicación compartida (`live_locations`);
- mensajes (`messages`).

Así el embudo es exacto aunque alguien apague las estadísticas. Además, el panel solo muestra **totales**.

## Errores

- **Captura** (`src/lib/telemetry/index.ts`):
  - errores JS no capturados (`ErrorUtils`), con la marca de si cerraron la app;
  - promesas rechazadas sin `catch` (Hermes, solo en producción);
  - pantallas que fallan (`ErrorScreen`);
  - errores inesperados de React Query. Los de red, sesión, permisos y servidor no se envían: ya se esperan y la pantalla los maneja.
- **Limpieza en el teléfono y otra vez en el servidor** (`private.scrub`): se borran correos, tokens, números de teléfono y la parte de consulta de las URL.
- **Agrupación** («issues»):
  - huella = nombre + mensaje normalizado (ids, números y hex fuera) + las 4 primeras funciones de la pila, sin líneas ni rutas;
  - el mismo fallo se agrupa aunque cambie de versión;
  - un error marcado como resuelto que vuelve en otra versión se reabre como **regresión**.
- **Frenos**:
  - el mismo error, una vez por minuto;
  - 25 por sesión;
  - 200 por persona y día;
  - 5.000 por hora en total, para que un bucle no llene la base.
- **Antes de iniciar sesión** también se envían, sin identificar a nadie: un fallo en la pantalla de entrada importa.
- **Versión**:
  - cada error lleva `app_version` y `release`;
  - `release` es el commit, que el workflow inyecta como `EXPO_PUBLIC_RELEASE`.

### Source maps (pilas legibles)

El workflow `EAS Update` exporta con `--source-maps`:

- los mapas **no se publican** con la actualización;
- se guardan como artefacto privado `sourcemaps-<commit>` durante 90 días.

Para traducir una pila del panel a archivo y línea:

```bash
node scripts/symbolicate.mjs <release> android pila.txt
```

Usa `gh run download` y `metro-symbolicate`, que viene con React Native. Los APK e IPA compilados también llevan el commit, pero sus mapas no se guardan todavía. Para esos, compila otra vez ese commit con `--source-maps`.

## Consentimiento y derechos

- Hay dos interruptores en **Ajustes > Privacidad > Datos de uso**: «Estadísticas de uso» e «Informes de errores». Se guardan en `privacy_settings.analytics_enabled` y `crash_reports_enabled`.
- Los dos están encendidos por defecto y se explican en la Política de Privacidad v1.2, que todos deben aceptar. El servidor vuelve a comprobarlo en cada envío.
- **Menores de 18: nunca hay estadísticas**:
  - el trigger del año de nacimiento las apaga;
  - `track_events` las rechaza aunque alguien encienda el interruptor.
- **Borrar**: «Borrar mis datos de uso» (`delete_my_analytics()`) elimina al instante:
  - los eventos;
  - los errores;
  - los días activos.
- **Exportar**: «Descargar mis datos» incluye `usage_events` y `error_reports`.
- **Retención**:
  - eventos y errores: 90 días;
  - días activos: 400 días, para medir la retención;
  - totales diarios sin personas (`private.metrics_daily`): sin límite.

## Flags y experimentos

- La tabla `public.feature_flags` guarda `key`, `enabled`, `rollout` (0-100) y `variants`.
- `my_flags()` decide cada flag con un **cubo estable por persona** (md5 de flag + persona):
  - la misma persona ve siempre la misma variante;
  - subir el porcentaje solo añade gente.
- En la app se usa `useFlag('clave')`, que devuelve `{ enabled, variant }`. La primera vez que alguien ve una variante en una sesión se registra `experiment_exposure`.
- Se crean por SQL; se encienden y apagan desde el panel.

```sql
insert into public.feature_flags (key, description, enabled, rollout, variants)
values ('mapa_compacto', 'Tarjetas más pequeñas en el mapa', true, 50, '{control,compacto}');
```

- Para medir un experimento:
  1. Toma a las personas con `experiment_exposure` de cada variante.
  2. Compara el evento objetivo de cada grupo en la misma ventana (por ejemplo, `message_sent` en 7 días).
  3. Decide con un mínimo de unas 100 personas por variante. Con menos, la diferencia suele ser ruido.

## Alertas

- Las alertas llegan al **teléfono por ntfy**, en un tema privado del equipo.
- El tema solo existe en la base de producción (`private.ops_config`), nunca en el repositorio.
- Hay dos tareas programadas con Supabase Cron:
  - **Cada 10 minutos** (`private.check_alerts`):
    - cada **error nuevo** o regresión: un aviso con nombre, mensaje, versión y número de veces;
    - **pico**: si en la última hora hay 20 errores o más y es más de 5 veces lo normal de las 23 horas anteriores. Como mucho un aviso por hora.
  - **Cada mañana a las 8:07 de República Dominicana** (`private.daily_digest`): personas activas de ayer, MAU, cuentas nuevas y errores. Además guarda el total diario.

### Recibirlas

1. Instala ntfy (Android o iPhone) y suscríbete al tema que te pasé por chat. Está guardado en producción, en `private.ops_config`.
2. **Correo** (opcional): ntfy.sh ya no envía correos anónimos.
   - Para recibirlas también por correo, crea una cuenta gratuita en ntfy.sh y verifica tu correo. El límite gratis es de 5 correos al día.
   - Después se añade el encabezado `Email` en `private.notify_ops`.

Para cambiar el tema:

```sql
update private.ops_config set value = '<tema nuevo>' where key = 'ntfy_topic';
```

## Cómo leer el panel

Está en **Ajustes > Métricas**. Solo aparece para quien está en `private.admins`. Se elige el periodo: 7, 30 o 90 días.

| Bloque | Qué es | Cómo leerlo |
|---|---|---|
| **Activos hoy / 30 d** | DAU y MAU: personas distintas con la app abierta | Una tendencia que sube es crecimiento real; un pico aislado suele ser un evento puntual |
| **DAU/MAU** | Qué parte de las personas del mes vuelve cada día | Más de 20 % es bueno para una app social; Presence, por ser de familia y seguridad, debería superar 40 % |
| **Activos por día** | Barras diarias | Una caída brusca tras una versión es señal de un fallo |
| **Retención día 1 / 7 / 30** | De quienes se registraron, cuántos volvieron exactamente ese día | El día 1 mide la primera impresión; el día 7, si encontraron valor; el día 30, si es un hábito. Con menos de 30 registros por cohorte, son cifras orientativas |
| **Activación** | Embudo: cuenta → perfil → círculo → ubicación → invitación → mensaje | El salto más grande es dónde mejorar. La métrica clave de Presence: llegar a «Están en un círculo» |
| **Funciones más usadas** | Personas distintas por evento | Una función que casi nadie usa es candidata a mejorar o quitar |
| **Velocidad** | Mediana (p50) y p75 del arranque y de las pantallas | Arranque en frío: objetivo < 2 s en p75. Si el p75 duplica la mediana, sufren los teléfonos lentos |
| **Tiempo real** | Caídas de la conexión y cuánto tarda en volver | Muchas caídas en una red o región apuntan a la conexión; muchas en todos, a Supabase o a nuestro código |
| **Errores por versión** | Errores, personas afectadas y cierres de la app | Compara una versión con la anterior: si sube, revierte o corrige rápido |
| **Errores abiertos** | Issues agrupados | Toca uno para marcarlo **Resuelto** (se reabre si vuelve en otra versión) o **Ignorar** (ruido conocido) |
| **Flags** | Interruptores y experimentos | Apagar un flag es el «botón de pánico» de una función nueva |

### Lista de cuentas

En **Ajustes > Cuentas** (solo admins, `public.admin_users()`): nombre, usuario, correo, fecha de
registro, última sesión y último día activo. No muestra ubicaciones, mensajes ni eventos. El último
día activo solo existe para quien tiene las estadísticas activadas.

### Rutina sugerida

- **Cada día**: leer el resumen de la mañana y revisar los errores nuevos.
- **Tras cada versión**: errores por versión en las primeras 24 h.
- **Cada semana**: activación, retención día 7 y funciones.

## Admins y puesta en marcha

Hay que hacerlo una vez en producción. Ya está hecho para el dueño:

```sql
insert into private.admins (user_id) select id from auth.users where email = '<correo>';
insert into private.ops_config values ('ntfy_topic', '<tema aleatorio>');
create extension if not exists pg_net;
```

## Fuentes consultadas (diciembre de 2026)

- Convención de nombres y plan de seguimiento:
  - [Segment, tracking plan best practices](https://www.twilio.com/docs/segment/protocols/tracking-plan/best-practices);
  - [Amplitude, data planning playbook](https://amplitude.com/docs/en/data/data-planning-playbook);
  - [Mixpanel, build a tracking strategy](https://docs.mixpanel.com/guides/guides-by-use-case/build-a-tracking-strategy);
  - [PostHog, product analytics best practices](https://posthog.com/docs/product-analytics/best-practices).
- [Precios de Sentry](https://sentry.io/pricing/) (plan gratis de 5.000 errores al mes y una persona) y [Bugsink, comparación](https://www.bugsink.com/blog/sentry-pricing-explained/).
- ntfy:
  - [correo en ntfy](https://docs.ntfy.sh/publish/): ya no hay correo anónimo; con una cuenta verificada, 5 al día gratis;
  - [notas de versión](https://docs.ntfy.sh/releases/).
- Expo SDK 58: `npx expo export --source-maps`, comprobado con `npx expo export --help` en este proyecto.
