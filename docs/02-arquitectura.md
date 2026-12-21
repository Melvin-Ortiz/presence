# 2. Arquitectura

## Stack

| Capa | Elección | Por qué |
|---|---|---|
| App móvil | **Expo SDK 58** (React Native 0.88, TypeScript), **Expo Router** | Un solo código para Android y iPhone |
| Ubicación | `expo-location` (API estable) + `expo-task-manager` | Tarea en segundo plano con servicio en primer plano en Android y modo `location` en iOS |
| Mapa | **MapLibre** (`@maplibre/maplibre-react-native`) con teselas gratuitas de **OpenFreeMap** | Sin clave, sin tarjeta y sin cuenta; mismo mapa en Android e iPhone. Google Maps exige activar facturación, por eso se descarta |
| Backend | **Supabase** (Postgres + Auth + Realtime + Storage + Edge Functions) | Login, base de datos con seguridad por filas, tiempo real y archivos sin administrar servidores |
| Notificaciones | **ntfy** publicado desde una Edge Function (+ notificaciones locales con `expo-notifications`, con `enableRemoteNotifications: false` en su config plugin para que no añada el permiso `aps-environment` que exige cuenta de pago) | Apple no da APNs sin cuenta de pago; ntfy funciona en iPhone y Android |
| Estado / datos | TanStack Query para datos remotos; estado local con React (Zustand solo si hace falta más adelante) | Caché y reintentos simples |
| Sesión | `@supabase/supabase-js` con el `localStorage` de `expo-sqlite` (guía actual de Supabase para Expo) | La tarea de fondo podrá leer la sesión sin UI |
| Builds | Android: Gradle local o GitHub Actions (Linux). iPhone: GitHub Actions macOS sin firmar. Sin EAS de pago | APK y IPA sin firmar, ambos gratis; ver [06-distribucion.md](06-distribucion.md) |

> `expo-location/next` existe pero está en beta en SDK 58; no usarlo hasta que sea estable.

> Expo Go **no sirve** para probar segundo plano: se necesita un *development build* (`expo-dev-client`).

## Componentes

```
┌──────────── App (Expo) ─────────────┐
│ UI (Expo Router)                    │
│  ├─ (auth) login / registro         │
│  ├─ (onboarding) permisos explicados│
│  └─ (app) mapa · chats · ajustes    │
│                                     │
│ Servicio de ubicación               │──► upsert live_locations
│  (TaskManager, se ejecuta sin UI)   │──► insert location_history
│                                     │
│ Cliente Supabase                    │◄── Realtime: live_locations, messages
└─────────────────────────────────────┘
                 │
┌──────────── Supabase ───────────────┐
│ Auth · Postgres (RLS) · Realtime    │
│ Storage (avatars)                   │
│ Edge Function `notify-message`      │──► ntfy ──► apps ntfy
│ pg_cron: purgar historial > 7 días  │
└─────────────────────────────────────┘
```

## Flujo de ubicación

1. La tarea `PRESENCE_LOCATION_TASK` se define en el nivel superior de un módulo (`src/location/task.ts`) que se importa desde el layout raíz, para que exista en cada arranque, incluso cuando el sistema despierta la app sin UI.
2. Se inicia con `Location.startLocationUpdatesAsync` tras conceder permisos:
   - Ritmo según movimiento (D31, `src/location/modes.ts` y `src/location/motion.ts`):
     - **App abierta** (cualquier pantalla, también en ahorro de batería): `accuracy: BestForNavigation`, una ubicación cada ~1 s, entregada y subida al instante. Además corre `watchPositionAsync` (`src/location/foreground.ts`), que entrega cada ubicación directo al JavaScript sin pasar por el programador de trabajos de Android; un vigilante lo reinicia si pasa 20 s sin datos.
     - **En movimiento con la app cerrada** (velocidad de 1,5 m/s o más): `accuracy: High`, una ubicación cada ~1 s (`timeInterval: 1000`, `distanceInterval: 0`), entregada al instante y subida al instante.
     - **Quieto en segundo plano**: `accuracy: Balanced`, Android cada ~10 s (`distanceInterval: 0`, va por tiempo para que llegue ubicación aunque la persona esté quieta) e iOS cada 10 m recorridos (iOS ignora `timeInterval`). Se entrega al instante para notar enseguida que empezó un viaje, pero la fila en vivo se sube como mucho cada 30 s.
     - Pasa a "quieto" tras 2 min sin movimiento. La propia tarea cambia sus opciones al detectar el cambio, también con la app en segundo plano (en Android solo cambia la petición de ubicación; el servicio en primer plano sigue el mismo).
   - `deferredUpdatesInterval: 0` salvo en ahorro de batería, con `deferredUpdatesDistance: 0`. Ver D24, D26 y D31.
   - El historial guarda como mucho un punto cada 30 s (`thinHistory`).
   - Al abrir la app o volver a primer plano se envía además una ubicación al momento (`reportCurrentPosition`), para aparecer en el mapa sin esperar al siguiente lote.
   - Si el interruptor de ubicación del teléfono está apagado, la app lo pide encender (docs/03, "Ubicación del teléfono apagada").
   - iOS: `activityType: Other`, `pausesUpdatesAutomatically: false`, `showsBackgroundLocationIndicator: true`.
   - Android: `foregroundService: { notificationTitle: "Presence está activo", notificationBody: "Compartiendo tu ubicación con tu círculo", killServiceOnDestroy: false }`.
3. En iOS, la API estable de `expo-location` (SDK 58) **ya activa** el monitoreo de **cambios significativos de ubicación**: su `EXLocationTaskConsumer` llama a `startUpdatingLocation` y a `startMonitoringSignificantLocationChanges` a la vez (verificado en el código de `expo-location@58.0.24`, ver [09-decisiones.md](09-decisiones.md)). Por eso **no** se planea un módulo nativo propio para esto. En la fase 3 se mide el comportamiento real; solo si la ubicación se pierde por horas se reabre la decisión.
4. Cada lote de ubicaciones recibido: se toma la más reciente y se hace **upsert** en `live_locations` (una fila por usuario) con lat, lng, precisión, velocidad, rumbo, batería y `recorded_at`. Se insertan todas en `location_history`. La regla "nunca reemplazar una ubicación más nueva por una más vieja" se aplica **también en el servidor** con un trigger `before update` en `live_locations` (si `new.recorded_at <= old.recorded_at`, se conserva la fila vieja), porque `upsert` de supabase-js no admite una condición `where`.
5. Si no hay red, se guardan en una cola local (`localStorage` de `expo-sqlite`, máximo 500 puntos, se descartan los más viejos) y se envían al recuperar conexión o al volver a la app. No reenviar ubicaciones más viejas que la última ya subida. El historial se inserta con `on conflict do nothing` sobre (`user_id`, `recorded_at`), así un reintento no duplica puntos.
6. **Pausa:** mientras `sharing_paused_until` está en el futuro, la tarea no guarda ni envía nada, ni siquiera en la cola local. La tarea lee una copia local del valor (no necesita red); la app la actualiza al pausar, al reanudar y al volver a primer plano.
7. La base de datos envía la ubicación por Realtime **Broadcast** al tema privado `loc:<id>` de cada persona que puede verla (`private.location_viewers`, la misma regla que RLS; D38) y su mapa mueve el marcador. Si el canal se cae, el mapa consulta cada 5 s hasta que vuelve; conectado, cada 15 s por si se pierde un evento, y al volver a primer plano al momento. El marcador se desliza a velocidad constante durante el tiempo que pasó desde la ubicación anterior, así no se detiene entre una y otra; la cámara en modo seguimiento hace lo mismo. Mi propio marcador usa cada ubicación del teléfono al momento, sin esperar la vuelta por el servidor.

La sesión de Supabase en la tarea de fondo se restaura desde `localStorage` de `expo-sqlite` (el mismo almacenamiento que usa la app); la tarea no depende de que haya UI montada. Al cerrar sesión o eliminar la cuenta se detiene la tarea y se borra la cola.

## Límites reales de segundo plano

### Android
- Requiere servicio en primer plano de tipo `location`, con **notificación fija** que no se puede ocultar. Sin él, Android entrega ubicación solo unas pocas veces por hora.
- **Reinicio del teléfono y cierre forzado:** la documentación de `expo-location` 58 dice que la ubicación en segundo plano se detiene si la persona termina la app y que una app terminada no se relanza sola en Android. El plugin declara `RECEIVE_BOOT_COMPLETED`, pero la API estable no trae un receptor de arranque. Para cumplir "tras reiniciar, el servicio vuelve solo" (fase 3) hace falta un **módulo local pequeño** (`modules/presence-device`, creado en la fase 2 y ampliado en la fase 3; Expo Modules API + config plugin) con un `BroadcastReceiver` de `BOOT_COMPLETED` que relance la tarea. Android 15 prohíbe iniciar ciertos servicios en primer plano desde `BOOT_COMPLETED` (cámara, sincronización de datos, multimedia, micrófono, llamadas); `location` no está en esa lista, pero hay que comprobarlo en el teléfono real.
- Android 10+: el permiso "Permitir todo el tiempo" se concede en una pantalla de ajustes aparte; Android 11+ abre los ajustes directamente.
- Android 13+: permiso de notificaciones necesario para ver la notificación del servicio y los mensajes.
- Optimización de batería: pedir exclusión (`REQUEST_IGNORE_BATTERY_OPTIMIZATIONS` con `expo-intent-launcher`, o abrir ajustes). Expo no expone `PowerManager.isIgnoringBatteryOptimizations`, así que el semáforo de este permiso necesita una función nativa mínima (en el mismo módulo local de Android). En Samsung, Xiaomi, Huawei, OnePlus hay ajustes extra ("Sin restricciones", "Inicio automático"); la pantalla de permisos debe dar instrucciones por fabricante (ver dontkillmyapp.com).
- Google Play exige justificar la ubicación en segundo plano con video; **no aplica** mientras se distribuya por APK.

### iOS
- La persona debe elegir **"Permitir siempre"**. iOS a veces primero concede "Mientras se usa" y más tarde pregunta si se mantiene "Siempre"; la app debe detectarlo y guiar a Ajustes.
- Debe estar activa la **Actualización en segundo plano** y no estar en **Modo de bajo consumo** (este reduce la frecuencia).
- iOS puede suspender la app; los cambios significativos de ubicación (~500 m) la despiertan (`expo-location` ya los activa; ver punto 3 del flujo).
- Si la persona **cierra la app deslizándola** en el selector, iOS detiene las actualizaciones normales hasta que la vuelva a abrir; los cambios significativos pueden relanzarla, pero no está garantizado. Es una limitación del sistema que ninguna app evita. La app debe mostrar a los demás "Sin actualizar desde…" y avisar a la persona si su ubicación lleva más de 1 h sin subir. Como una app cerrada no puede reaccionar, el aviso se hace con una **notificación local programada por adelantado**: cada subida exitosa reprograma una notificación para dentro de 1 h; si no hay más subidas, se dispara sola. Una tarea `pg_cron` + ntfy queda como refuerzo.
- La flecha de ubicación y el indicador azul en la barra de estado son normales y deben explicarse.

## Chat

- Tabla `messages` con inserción directa desde el cliente (RLS valida que el autor es miembro de la conversación).
- Recepción en vivo con Realtime `postgres_changes` (INSERT en `messages` filtrado por `conversation_id`).
- "Escribiendo…" con Realtime **Broadcast** (sin escribir en base de datos) y presencia en línea con Realtime **Presence**.
- Leído: `conversation_members.last_read_at`.
- Push: la app del autor, después de insertar el mensaje, llama a la Edge Function `notify-message` con el id del mensaje (D18). La función comprueba con el JWT que el autor es quien llama, marca el mensaje como avisado (`notified_at`, una sola vez) y publica en ntfy a los otros miembros: no al autor, ni a quien silenció el chat, ni a quien lo tiene abierto. "Abierto" = su `last_read_at` tiene menos de 30 s; la pantalla del chat lo renueva cada 20 s. El tema ntfy de cada persona vive en `notification_settings` (solo su dueño lo lee). El aviso dice "Nuevo mensaje de Nombre", sin el texto.
- Navegación: no hay pestañas. El mapa ocupa toda la pantalla y tiene accesos a Chats (con el número de no leídos), Círculos y Ajustes (D19). El aviso de ntfy abre `presence://chats/<id>`.

## Sin conexión y errores (v2, bloque 8)

- **Detección**: `@react-native-community/netinfo` alimenta el `onlineManager` de React Query (`src/lib/network.ts`). Sin red, las consultas se pausan y se reanudan solas al volver, y arriba aparece el aviso "Sin conexión · se enviará al volver" (`src/ui/OfflineBanner.tsx`).
- **Reintentos**: solo para fallos pasajeros (sin red, tiempo agotado, 408, 429, 5xx y caída de conexión de PostgREST), como mucho 3, con espera de 1, 2 y 4 s (máximo 15 s). Los errores de permisos (RLS), de validación y de sesión no se reintentan: fallarían igual.
- **Tiempo máximo por petición**: 20 s, y 90 s para subir fotos (`src/lib/fetch-timeout.ts`, pasado a `createClient` como `global.fetch`). Así no queda un indicador de carga girando para siempre con mala cobertura.
- **Cola de ubicaciones**: además de al volver a la app, se vacía en cuanto vuelve la conexión.
- **Pantalla de error**: si una pantalla falla, `ErrorBoundary` de expo-router muestra "Algo no salió bien" con **Reintentar** en lugar de cerrar la app (`src/ui/ErrorScreen.tsx`). No depende del tema ni de las fuentes, porque puede mostrarse antes de que carguen.
- **Teclado**: Android es *edge-to-edge* desde el SDK 58 y la ventana ya no se encoge con el teclado. Todas las pantallas con campos usan `KeyboardAvoidingView` con `behavior="padding"` en las dos plataformas, y como desplazamiento la altura de la cabecera (`src/ui/keyboard.tsx`), según la guía de teclado de Expo.
- **Arranque**: si leer la sesión guardada falla, la app arranca sin sesión en vez de quedarse en la pantalla de carga.

## Seguridad y privacidad

- RLS activo en **todas** las tablas. Ninguna tabla sin políticas.
- Una persona ve la ubicación de otra solo si comparten al menos un círculo y la otra no está en pausa.
- Claves: solo la *publishable key* (`sb_publishable_…`) en la app. La *secret key* (`sb_secret_…`) solo en Edge Functions. Las claves heredadas `anon` y `service_role` dejan de existir a principios de 2027, por eso no se usan.
- `location_history` se purga a los 7 días con `pg_cron`.
- Eliminar cuenta: Edge Function `delete-account` que borra datos y el usuario de Auth.

## Estructura de carpetas propuesta

```
app.config.ts             # config Expo, plugins, permisos, lee .env
modules/presence-device/  # módulo local: optimización de batería (Android) y actualización en segundo plano (iOS) desde la fase 2; relanzar tras reinicio (fase 3)
src/
  app/                    # rutas Expo Router
    _layout.tsx           # importa src/location/task.ts, provee sesión
    sign-in.tsx, register.tsx   # protegidas con Stack.Protected (sin sesión)
    (app)/onboarding.tsx  # un paso por permiso, en orden, antes del diálogo del sistema
    (app)/_layout.tsx     # Stack; sincroniza permission_status y arranca la tarea (tabs Mapa/Chats/Ajustes en la fase 4)
    (app)/index.tsx       # mapa (fase 3); (app)/circles/index.tsx lista de círculos; (app)/pause.tsx
    (app)/chats/index.tsx, chats/[id].tsx
    (app)/settings/index.tsx, settings/permissions.tsx, settings/circles.tsx
  location/task.ts, service.ts, queue.ts
  permissions/catalog.ts  # catálogo de permisos con textos (ver 03-permisos.md)
  permissions/status.ts, manufacturers.ts, system.ts, use-permissions.ts
  lib/supabase.ts
  features/…              # hooks y componentes por dominio
plugins/                  # config plugins locales (firma del APK)
supabase/
  config.jsonc            # configuración de la CLI de Supabase
  migrations/             # SQL del modelo de datos
  tests/                  # pruebas de RLS (Postgres local, sin Docker)
  functions/notify-message, delete-account, _shared/notify-rules.ts (reglas puras con pruebas)
.github/workflows/        # ci.yml, android-apk.yml, ios-unsigned.yml
```
